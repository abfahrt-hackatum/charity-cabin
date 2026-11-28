import { error, fail, redirect } from '@sveltejs/kit';
import { asc, eq, inArray } from 'drizzle-orm';
import { normalisePercents } from '#lib/domain.js';
import { getAllocations, getCatalog, syncDonations } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import {
	CHECKOUT_ORIGIN,
	changeSubscriptionAmount,
	liveSubscription,
	paymentConfig,
	startCheckout
} from '#lib/server/payments.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const [allocations, ngos] = await Promise.all([
		getAllocations(locals.user!.id),
		db
			.select({
				id: schema.ngo.id,
				shortName: schema.ngo.shortName,
				color: schema.ngo.color,
				logoUrl: schema.ngo.logoUrl
			})
			.from(schema.ngo)
			.orderBy(asc(schema.ngo.shortName))
	]);
	const user = locals.user!;
	const payments = paymentConfig();
	let subscription: { amount: number; nextPayment: number } | null = null;
	if (payments.enabled && user.stripeSubscriptionId) {
		try {
			const sub = await liveSubscription(user);
			if (sub) subscription = { amount: sub.amount, nextPayment: sub.nextPayment };
		} catch (e) {
			console.error('Stripe subscription lookup failed', e);
		}
	}
	return {
		allocations,
		ngos,
		email: user.email,
		payments: {
			...payments,
			subscribed: !!user.stripeSubscriptionId,
			/** Running Stripe subscription (amount in euros, next payment as ms timestamp). */
			subscription,
			/** Donations come from Stripe invoices, not from the demo clock. */
			stripeDonor: !!user.stripeCustomerId
		},
		/** Back from Stripe Checkout: 'done' | 'canceled' | 'failed'. */
		payment: url.searchParams.get('payment')
	};
};

export const actions = {
	giving: async ({ request, locals, url }) => {
		const user = locals.user;
		if (!user) error(401);
		const data = await request.formData();
		const amount = Math.round(Number(data.get('amount')));
		const ngoIds = data.getAll('ngo').map(String);
		const weights = data.getAll('weight').map(Number);
		if (!Number.isFinite(amount) || amount < 1 || amount > 1000)
			return fail(400, { giving: true, error: 'Please choose between 1 € and 1000 € a month.' });
		if (
			!ngoIds.length ||
			ngoIds.length > 4 ||
			new Set(ngoIds).size !== ngoIds.length ||
			ngoIds.length !== weights.length
		)
			return fail(400, {
				giving: true,
				error: 'Please choose up to four different organisations.'
			});
		const known = await db
			.select({ id: schema.ngo.id })
			.from(schema.ngo)
			.where(inArray(schema.ngo.id, ngoIds));
		if (known.length !== ngoIds.length)
			return fail(400, { giving: true, error: 'Unknown organisation.' });
		const percents = normalisePercents(weights.map((w) => (Number.isFinite(w) ? w : 0)));
		const rows = ngoIds
			.map((ngoId, i) => ({ userId: user.id, ngoId, percent: percents[i] }))
			.filter((r) => r.percent > 0);
		if (!rows.length)
			return fail(400, { giving: true, error: 'Please give at least one organisation a share.' });
		const payments = paymentConfig();
		const skip = data.get('intent') === 'skip';
		if (skip && !payments.skippable)
			return fail(400, { giving: true, error: 'Payment cannot be skipped.' });

		const saveSplit = () =>
			db.batch([
				db.delete(schema.allocation).where(eq(schema.allocation.userId, user.id)),
				db.insert(schema.allocation).values(rows)
			]);
		if (payments.enabled && !skip) {
			let checkoutUrl: string | undefined;
			let nextPayment: number | undefined;
			try {
				const sub = await liveSubscription(user);
				if (!sub) {
					// no running subscription: Checkout asks for the payment (amount saved on return)
					await saveSplit();
					checkoutUrl = await startCheckout({ user, amount, origin: url.origin, from: 'settings' });
				} else if (sub.amount !== amount && data.get('confirm') !== String(amount)) {
					// never change what we charge without the donor's explicit OK: ask first, save nothing
					return {
						giving: true,
						confirm: { from: sub.amount, to: amount, nextPayment: sub.nextPayment }
					};
				} else {
					await changeSubscriptionAmount(sub, amount);
					if (sub.amount !== amount) nextPayment = sub.nextPayment;
					await saveSplit();
				}
			} catch (e) {
				console.error('Stripe update failed', e);
				return fail(502, {
					giving: true,
					error: 'Payment is unavailable, nothing was changed.'
				});
			}
			if (checkoutUrl) redirect(303, checkoutUrl, { external: [CHECKOUT_ORIGIN] });
			await db
				.update(schema.user)
				.set({ monthlyAmount: amount })
				.where(eq(schema.user.id, user.id));
			return { giving: true, saved: true, changed: nextPayment ? { amount, nextPayment } : null };
		}
		await saveSplit();
		await db.update(schema.user).set({ monthlyAmount: amount }).where(eq(schema.user.id, user.id));
		return { giving: true, saved: true, changed: null };
	},
	time: async ({ request, locals }) => {
		const user = locals.user;
		if (!user) error(401);
		const days = Number((await request.formData()).get('days'));
		if (![1, 7, 30].includes(days)) return fail(400, { error: 'Invalid step.' });
		const unlockedBefore = new Set(
			(await getCatalog(user)).filter((i) => i.loyalty?.unlocked).map((i) => i.id)
		);
		const later = { ...user, timeOffsetDays: user.timeOffsetDays + days };
		await db
			.update(schema.user)
			.set({ timeOffsetDays: later.timeOffsetDays })
			.where(eq(schema.user.id, user.id));
		// record the donation months that started, so loyalty rewards can unlock right away
		if (later.subscriptionStart) await syncDonations(later);
		const unlocked = (await getCatalog(later))
			.filter((i) => i.loyalty?.unlocked && !i.owned && !unlockedBefore.has(i.id))
			.map((i) => ({ id: i.id, name: i.name, ngoName: i.loyalty!.ngoName }));
		return { skipped: days, unlocked };
	}
} satisfies Actions;

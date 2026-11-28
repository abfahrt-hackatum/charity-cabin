import { error, fail, redirect } from '@sveltejs/kit';
import { asc, eq, inArray } from 'drizzle-orm';
import { normalisePercents, virtualNow, signupBonus } from '#lib/domain.js';
import { syncDonations } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import { CHECKOUT_ORIGIN, startCheckout } from '#lib/server/payments.js';
import { paymentsFor } from '#lib/server/pitch.js';
import type { Actions, PageServerLoad } from './$types';

const MAX_NGOS = 12;

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user?.subscriptionStart) redirect(303, '/room');
	const [categories, ngos] = await Promise.all([
		db.select().from(schema.category).orderBy(asc(schema.category.sort)),
		db.select().from(schema.ngo).orderBy(asc(schema.ngo.sort), asc(schema.ngo.name))
	]);
	// ?payment=canceled|failed: back from Stripe Checkout without paying
	return {
		categories,
		ngos,
		payments: paymentsFor(locals.user?.id),
		paymentError: url.searchParams.has('payment')
	};
};

export const actions = {
	default: async ({ request, locals, url }) => {
		const user = locals.user;
		if (!user) error(401);
		// already giving (e.g. a second tab, or the pitch phone switched accounts meanwhile):
		// never overwrite a running gift from a stale onboarding screen
		if (user.subscriptionStart) redirect(303, '/room');
		const data = await request.formData();
		const ngoIds = data.getAll('ngo').map(String);
		const weights = data.getAll('weight').map(Number);
		const amount = Math.round(Number(data.get('amount')));
		const payments = paymentsFor(user.id);
		const pay = payments.enabled && data.get('intent') !== 'skip';
		if (!pay && !payments.skippable) return fail(400, { error: 'Payment cannot be skipped.' });

		// four suggestions, plus any the donor added from "more for your causes"
		if (!ngoIds.length || ngoIds.length > MAX_NGOS || ngoIds.length !== weights.length)
			return fail(400, { error: `Please choose up to ${MAX_NGOS} organisations.` });
		if (!Number.isFinite(amount) || amount < 1 || amount > 1000)
			return fail(400, { error: 'Please choose a monthly amount between 1 € and 1000 €.' });
		const known = await db
			.select({ id: schema.ngo.id })
			.from(schema.ngo)
			.where(inArray(schema.ngo.id, ngoIds));
		if (known.length !== new Set(ngoIds).size) return fail(400, { error: 'Unknown organisation.' });

		const percents = normalisePercents(weights.map((w) => (Number.isFinite(w) ? w : 0)));
		const allocations = ngoIds
			.map((ngoId, i) => ({ userId: user.id, ngoId, percent: percents[i] }))
			.filter((a) => a.percent > 0);
		if (!allocations.length)
			return fail(400, { error: 'Please give at least one organisation a share.' });

		// with Stripe, the gift starts once paid (see /payments/return)
		const start = pay ? null : new Date(virtualNow(user.timeOffsetDays));
		await db.batch([
			db.delete(schema.allocation).where(eq(schema.allocation.userId, user.id)),
			db.insert(schema.allocation).values(allocations),
			db
				.update(schema.user)
				.set({
					monthlyAmount: amount,
					subscriptionStart: start,
					// welcome gift once giving starts (with Stripe: after payment, see payments.ts)
					...(start ? { signupBonus: signupBonus(user, amount) } : {})
				})
				.where(eq(schema.user.id, user.id))
		]);
		if (pay) {
			let checkoutUrl: string;
			try {
				checkoutUrl = await startCheckout({ user, amount, origin: url.origin, from: 'onboarding' });
			} catch (e) {
				console.error('Stripe checkout failed', e);
				return fail(502, { error: 'Payment is unavailable right now. Please try again.' });
			}
			redirect(303, checkoutUrl, { external: [CHECKOUT_ORIGIN] });
		}
		await syncDonations({ ...user, monthlyAmount: amount, subscriptionStart: start });
		redirect(303, '/room?welcome');
	}
} satisfies Actions;

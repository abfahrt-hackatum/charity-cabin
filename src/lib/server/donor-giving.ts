import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { normalisePercents, signupBonus, virtualNow } from '#lib/domain.js';
import { getAllocations, getCatalog, syncDonations } from './account';
import { db, schema } from './db';
import type { User } from './db/schema';
import {
	changeSubscriptionAmount,
	liveSubscription,
	paymentConfig,
	startCheckout
} from './payments';
import { paymentsFor } from './pitch';

export type Giving = {
	amount: number;
	ngoIds: string[];
	weights: number[];
	skip: boolean;
	confirmAmount?: number;
};

type Allocation = { userId: string; ngoId: string; percent: number };
type Checkout = (user: User, amount: number, allocations: Allocation[]) => Promise<string>;

const issue = (message: string, status = 400) => ({ error: message, status });

export function webGiving(data: FormData): Giving {
	const confirm = data.get('confirm');
	return {
		amount: Math.round(Number(data.get('amount'))),
		ngoIds: data.getAll('ngo').map(String),
		weights: data.getAll('weight').map(Number),
		skip: data.get('intent') === 'skip',
		confirmAmount:
			typeof confirm === 'string' && confirm === String(Number(confirm))
				? Number(confirm)
				: undefined
	};
}

export function webCheckout(origin: string, from: 'onboarding' | 'settings'): Checkout {
	return (user, amount) => startCheckout({ user, amount, origin, from });
}

async function allocationRows(user: User, giving: Giving, onboarding: boolean) {
	const { amount, ngoIds, weights } = giving;
	const max = onboarding ? 12 : 4;
	if (!Number.isInteger(amount) || amount < 1 || amount > 1000)
		return issue(
			onboarding
				? 'Please choose a monthly amount between 1 € and 1000 €.'
				: 'Please choose between 1 € and 1000 € a month.'
		);
	if (
		!ngoIds.length ||
		ngoIds.length > max ||
		new Set(ngoIds).size !== ngoIds.length ||
		ngoIds.length !== weights.length
	)
		return issue(
			onboarding
				? 'Please choose up to 12 different organisations.'
				: 'Please choose up to four different organisations.'
		);
	const known = await db
		.select({ id: schema.ngo.id })
		.from(schema.ngo)
		.where(inArray(schema.ngo.id, ngoIds));
	if (known.length !== ngoIds.length) return issue('Unknown organisation.');
	const percents = normalisePercents(weights.map((w) => (Number.isFinite(w) ? w : 0)));
	const rows = ngoIds
		.map((ngoId, i) => ({ userId: user.id, ngoId, percent: percents[i] }))
		.filter((r) => r.percent > 0);
	return rows.length ? { rows } : issue('Please give at least one organisation a share.');
}

export async function getOnboarding(user: User | null) {
	const [categories, ngos] = await Promise.all([
		db.select().from(schema.category).orderBy(asc(schema.category.sort)),
		db.select().from(schema.ngo).orderBy(asc(schema.ngo.sort), asc(schema.ngo.name))
	]);
	return { categories, ngos, payments: paymentsFor(user?.id) };
}

export async function startGiving(user: User, giving: Giving, checkout: Checkout) {
	if (user.subscriptionStart) return issue('Your monthly gift is already set up.', 409);
	const payments = paymentsFor(user.id);
	const pay = payments.enabled && !giving.skip;
	if (!pay && !payments.skippable) return issue('Payment cannot be skipped.');
	const parsed = await allocationRows(user, giving, true);
	if ('error' in parsed) return parsed;
	const { amount } = giving;
	let checkoutUrl: string | undefined;
	if (pay) {
		try {
			checkoutUrl = await checkout(user, amount, parsed.rows);
		} catch (cause) {
			if (cause instanceof CheckoutInProgress) return issue(cause.message, 409);
			console.error('Charity Cabin Stripe checkout failed');
			return issue('Payment is unavailable right now. Please try again.', 502);
		}
	}
	const start = pay ? null : new Date(virtualNow(user.timeOffsetDays));
	const notStarted = and(eq(schema.user.id, user.id), isNull(schema.user.subscriptionStart));
	const stillNew = sql`EXISTS (SELECT 1 FROM user WHERE ${notStarted})`;
	const rows = sql.join(
		parsed.rows.map((a) => sql`SELECT ${a.userId}, ${a.ngoId}, ${a.percent} WHERE ${stillNew}`),
		sql` UNION ALL `
	);
	const [, , updated] = await db.batch([
		db.delete(schema.allocation).where(and(eq(schema.allocation.userId, user.id), stillNew)),
		db.insert(schema.allocation).select(rows),
		db
			.update(schema.user)
			.set({
				monthlyAmount: amount,
				subscriptionStart: start,
				...(start ? { signupBonus: signupBonus(user, amount) } : {})
			})
			.where(notStarted)
			.returning({ id: schema.user.id })
	]);
	if (!updated.length) return issue('Your monthly gift is already set up.', 409);
	if (checkoutUrl) return { checkoutUrl };
	await syncDonations({ ...user, monthlyAmount: amount, subscriptionStart: start });
	return { started: true as const };
}

export async function getSettings(user: User) {
	const [allocations, ngos] = await Promise.all([
		getAllocations(user.id),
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
	const payments = paymentConfig();
	let subscription: { amount: number; nextPayment: number } | null = null;
	if (payments.enabled && user.stripeSubscriptionId) {
		try {
			const sub = await liveSubscription(user);
			if (sub) subscription = { amount: sub.amount, nextPayment: sub.nextPayment };
		} catch {
			console.error('Charity Cabin Stripe subscription lookup failed');
		}
	}
	return {
		allocations,
		ngos,
		email: user.email,
		payments: {
			...payments,
			subscribed: !!user.stripeSubscriptionId,
			subscription,
			stripeDonor: !!user.stripeCustomerId
		}
	};
}

export class CheckoutInProgress extends Error {}

export async function editGiving(user: User, giving: Giving, checkout: Checkout) {
	const parsed = await allocationRows(user, giving, false);
	if ('error' in parsed) return parsed;
	const { amount, skip } = giving;
	const payments = paymentConfig();
	if (skip && !payments.skippable) return issue('Payment cannot be skipped.');

	const removeSplit = () =>
		db.delete(schema.allocation).where(eq(schema.allocation.userId, user.id));
	const insertSplit = () => db.insert(schema.allocation).values(parsed.rows);
	const saveGiving = () =>
		db.batch([
			removeSplit(),
			insertSplit(),
			db.update(schema.user).set({ monthlyAmount: amount }).where(eq(schema.user.id, user.id))
		]);
	if (!payments.enabled || skip) {
		await saveGiving();
		return { saved: true as const, changed: null };
	}

	try {
		const sub = await liveSubscription(user);
		if (!sub) {
			const checkoutUrl = await checkout(user, amount, parsed.rows);
			await db.batch([removeSplit(), insertSplit()]);
			return { checkoutUrl };
		}
		if (sub.amount !== amount && giving.confirmAmount !== amount)
			return { confirm: { from: sub.amount, to: amount, nextPayment: sub.nextPayment } };
		await changeSubscriptionAmount(sub, amount);
		await saveGiving();
		return {
			saved: true as const,
			changed: sub.amount !== amount ? { amount, nextPayment: sub.nextPayment } : null
		};
	} catch (cause) {
		if (cause instanceof CheckoutInProgress) return issue(cause.message, 409);
		console.error('Charity Cabin Stripe subscription update failed');
		return issue('Payment is unavailable, please try again.', 502);
	}
}

export async function advanceTime(user: User, days: number) {
	if (!paymentConfig().skippable) return issue('Demo time controls are unavailable.', 403);
	if (![1, 7, 30].includes(days)) return issue('Invalid step.');
	const unlockedBefore = new Set(
		(await getCatalog(user)).filter((i) => i.loyalty?.unlocked).map((i) => i.id)
	);
	const [updated] = await db
		.update(schema.user)
		.set({ timeOffsetDays: user.timeOffsetDays + days })
		.where(and(eq(schema.user.id, user.id), eq(schema.user.timeOffsetDays, user.timeOffsetDays)))
		.returning();
	if (!updated) return issue('Your cabin changed. Refresh and try again.', 409);
	if (updated.subscriptionStart) await syncDonations(updated);
	const unlocked = (await getCatalog(updated))
		.filter((i) => i.loyalty?.unlocked && !i.owned && !unlockedBefore.has(i.id))
		.map((i) => ({ id: i.id, name: i.name, ngoName: i.loyalty!.ngoName }));
	return { skipped: days, unlocked };
}

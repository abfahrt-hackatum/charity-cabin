// Pure game/donation rules (shared by server and UI, unit-tested in domain.test.ts).

export const DAY_MS = 86_400_000;
/** A donation "month" is 30 days long; tokens drip over these 30 days. */
export const MONTH_DAYS = 30;

/** "Now" for a user, shifted by the demo time controls. */
export function virtualNow(timeOffsetDays: number, now = Date.now()): number {
	return now + timeOffsetDays * DAY_MS;
}

export type Clock = {
	/** Whole days since the subscription started (0 on the first day). */
	elapsedDays: number;
	/** 1-based index of the current donation month. */
	currentMonth: number;
	/** 0-based day inside the current month (0..29). */
	dayInMonth: number;
};

export function clock(subscriptionStart: number, virtualNowMs: number): Clock {
	const elapsedDays = Math.max(0, Math.floor((virtualNowMs - subscriptionStart) / DAY_MS));
	return {
		elapsedDays,
		currentMonth: Math.floor(elapsedDays / MONTH_DAYS) + 1,
		dayInMonth: elapsedDays % MONTH_DAYS
	};
}

/**
 * Splits a monthly amount (whole euros) into cents per NGO. Percentages sum to 100,
 * any rounding remainder goes to the largest share so the total is exact.
 */
export function splitDonation(
	monthlyEuros: number,
	allocations: { ngoId: string; percent: number }[]
): { ngoId: string; amountCents: number }[] {
	const total = Math.round(monthlyEuros * 100);
	const active = allocations.filter((a) => a.percent > 0);
	const sumPct = active.reduce((s, a) => s + a.percent, 0);
	if (!active.length || sumPct <= 0 || total <= 0) return [];
	const parts = active.map((a) => ({
		ngoId: a.ngoId,
		amountCents: Math.floor((total * a.percent) / sumPct)
	}));
	const rest = total - parts.reduce((s, p) => s + p.amountCents, 0);
	parts.reduce((max, p) => (p.amountCents > max.amountCents ? p : max)).amountCents += rest;
	return parts;
}

/**
 * Tokens earned so far: 1 € = 1 token. Each month's donation is dripped in daily
 * increments over 30 days (the first day's share is available immediately).
 */
export function earnedTokens(
	centsByMonth: Map<number, number>,
	{ currentMonth, dayInMonth }: Pick<Clock, 'currentMonth' | 'dayInMonth'>
): number {
	let cents = 0;
	for (const [month, amount] of centsByMonth) {
		if (month < currentMonth) cents += amount;
		else if (month === currentMonth) cents += (amount * (dayInMonth + 1)) / MONTH_DAYS;
	}
	return Math.floor(cents / 100);
}

/** Tokens that drip per day at a given monthly amount (for UI hints). */
export const tokensPerDay = (monthlyEuros: number) => monthlyEuros / MONTH_DAYS;

export type Wallet = { earned: number; collected: number; spent: number };

export function wallet({ earned, collected, spent }: Wallet) {
	return {
		/** Ready to collect via the daily reward button. */
		claimable: Math.max(0, earned - collected),
		/** Spendable tokens. */
		balance: Math.max(0, collected - spent)
	};
}

export function loyaltyProgress(monthsSupported: number, requiredMonths: number) {
	const required = Math.max(1, requiredMonths);
	return {
		unlocked: monthsSupported >= required,
		remaining: Math.max(0, required - monthsSupported),
		ratio: Math.min(1, monthsSupported / required)
	};
}

/** Normalises slider values to integer percentages that sum to exactly 100. */
export function normalisePercents(values: number[]): number[] {
	const sum = values.reduce((s, v) => s + Math.max(0, v), 0);
	if (sum <= 0) {
		const even = Math.floor(100 / values.length);
		return values.map((_, i) => even + (i < 100 - even * values.length ? 1 : 0));
	}
	const exact = values.map((v) => (Math.max(0, v) / sum) * 100);
	const floored = exact.map(Math.floor);
	let rest = 100 - floored.reduce((s, v) => s + v, 0);
	const order = exact.map((v, i) => [v - floored[i], i] as const).sort((a, b) => b[0] - a[0]);
	for (const [, i] of order) {
		if (rest-- <= 0) break;
		floored[i]++;
	}
	return floored;
}

/** One row of the "Share your 100%" sliders. */
export type SplitRow = { id: string; name: string; color: string };

/**
 * Sets share `index` to `value` (0–100) and spreads the rest over the other shares in proportion to
 * their current size (evenly if they are all 0), so the integer shares always add up to 100.
 */
export function rebalance(shares: number[], index: number, value: number): number[] {
	if (shares.length <= 1) return shares.map(() => 100);
	const v = Math.min(100, Math.max(0, Math.round(value)));
	const others = shares.filter((_, i) => i !== index);
	const rest = normalisePercents(others).map((p) => (p * (100 - v)) / 100);
	const floored = rest.map(Math.floor);
	let left = 100 - v - floored.reduce((s, x) => s + x, 0);
	const order = rest.map((x, i) => [x - floored[i], i] as const).sort((a, b) => b[0] - a[0]);
	for (const [, i] of order) {
		if (left-- <= 0) break;
		floored[i]++;
	}
	const out = [...floored];
	out.splice(index, 0, v);
	return out;
}

export const OFFER_COUNT = 5;

/** Stable 32-bit FNV-1a hash, used for a per-user shop order. */
export function hash(str: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < str.length; i++) {
		h ^= str.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return h >>> 0;
}

/**
 * The shop shows OFFER_COUNT items at a time: available items (not owned, unlocked), unlocked
 * NGO exclusives first, then a stable per-user order. Buying an item removes it, so the next
 * item in the same order moves up and the other offers stay.
 */
export function pickOffers<T extends { id: string; available: boolean; loyalty: unknown }>(
	items: T[],
	userId: string,
	count = OFFER_COUNT
): T[] {
	return items
		.filter((i) => i.available)
		.map((i) => ({ i, exclusive: i.loyalty ? 0 : 1, h: hash(userId + ':' + i.id) }))
		.sort((a, b) => a.exclusive - b.exclusive || a.h - b.h || a.i.id.localeCompare(b.i.id))
		.slice(0, count)
		.map((x) => x.i);
}

/** UI name of the in-app currency (internally "tokens"): "1 glimmer", "12 glimmers". */
export const glimmers = (n: number) => `${n} glimmer${n === 1 ? '' : 's'}`;

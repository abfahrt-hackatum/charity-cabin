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
		/** Collected tokens not spent yet (the balance pill). */
		balance: Math.max(0, collected - spent),
		/** What can be spent right now: the balance plus anything waiting to be collected. */
		spendable: Math.max(0, earned - spent)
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

/** Drops float noise (33.33333333333334 → 33.333333), so shares compare and add up cleanly. */
const clean = (x: number) => Math.round(x * 1e6) / 1e6;

/**
 * Shares keep their exact value (a third is 33.333 %), so even shares are always exactly even.
 * `formatShare` shows them with at most one decimal.
 */
export function roundShares(exact: number[]): number[] {
	return exact.map(clean);
}

/** A share for display: "50%", "12.5%", "33.3%". */
export const formatShare = (percent: number) => `${Math.round(percent * 10) / 10}%`;

/** Normalises slider values to exact percentages that sum to 100. */
export function normalisePercents(values: number[]): number[] {
	const sum = values.reduce((s, v) => s + Math.max(0, v), 0);
	return roundShares(
		values.map((v) => (sum > 0 ? (Math.max(0, v) / sum) * 100 : 100 / values.length))
	);
}

/** One row of the "Share your 100%" sliders. */
export type SplitRow = { id: string; name: string; color: string; logoUrl?: string | null };

/**
 * Sets share `index` to `value` (0–100) and spreads the rest over the other shares in proportion to
 * their size (evenly if they are all 0), so the integer shares always add up to 100. Rounds once
 * (largest remainder), so equal shares stay equal (at most 1 apart). While dragging, pass the
 * shares from the start of the drag, not the last result, so rounding never accumulates.
 */
export function rebalance(shares: number[], index: number, value: number): number[] {
	if (shares.length <= 1) return shares.map(() => 100);
	const v = Math.min(100, Math.max(0, clean(value)));
	const others = shares.filter((_, i) => i !== index).map((x) => Math.max(0, x));
	const sum = others.reduce((s, x) => s + x, 0);
	const weights = sum > 0 ? others : others.map(() => 1);
	const total = sum > 0 ? sum : others.length;
	const floored = roundShares(weights.map((w) => (w / total) * (100 - v)));
	const out = [...floored];
	out.splice(index, 0, v);
	return out;
}

/**
 * The values a split slider stops at for `count` organisations: every 5 %, plus the even shares
 * (33.3 % and 66.7 % for three, 12.5 % steps for eight). A 5 % stop right next to an even share is left out.
 */
export function shareStops(count: number): number[] {
	const even = Array.from({ length: Math.max(0, count - 1) }, (_, k) => {
		const x = ((k + 1) * 100) / count;
		return clean(x);
	});
	const fives = Array.from({ length: 21 }, (_, k) => k * 5).filter(
		(f) => !even.some((e) => e !== f && Math.abs(e - f) <= 2)
	);
	return [...new Set([...fives, ...even])].sort((a, b) => a - b);
}

/** Index of the stop closest to `value`. */
export const nearestStop = (stops: number[], value: number) =>
	stops.reduce((best, s, i) => (Math.abs(s - value) < Math.abs(stops[best] - value) ? i : best), 0);

/**
 * Moves share `index` to `value` while the shares the donor already set (`locked`, other indices,
 * least recently moved first) keep their value: only the untouched shares make up the
 * difference, evenly, so they always add up to 100.
 * - Untouched shares at 0 and still too much: the locked shares give way, oldest first.
 * - Every other share already set: the least recently moved one gives way first.
 * While dragging, pass the shares from the start of the drag, so dragging back restores them.
 */
export function rebalanceLocked(
	shares: number[],
	index: number,
	value: number,
	locked: number[]
): number[] {
	if (shares.length <= 1) return shares.map(() => 100);
	const v = Math.min(100, Math.max(0, clean(value)));
	const others = shares.map((_, i) => i).filter((i) => i !== index);
	let held = locked.filter((i) => i !== index && i >= 0 && i < shares.length);
	let free = others.filter((i) => !held.includes(i));
	if (!free.length) [free, held] = [[held[0]], held.slice(1)];

	const out = [...shares];
	out[index] = v;
	const pool = clean(100 - v - held.reduce((s, i) => s + shares[i], 0));
	if (pool >= 0) {
		const even = roundShares(free.map(() => pool / free.length));
		free.forEach((i, k) => (out[i] = even[k]));
	} else {
		for (const i of free) out[i] = 0;
		let deficit = -pool;
		for (const i of held) {
			const take = clean(Math.min(out[i], deficit));
			out[i] = clean(out[i] - take);
			deficit = clean(deficit - take);
		}
	}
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

/** Items the shop offers right after unlocked NGO exclusives, in this order. */
export const SHOP_PRIORITY = ['fireplace', 'bed', 'table', 'record-player'];

/** Shop rank: unlocked exclusives (0), then SHOP_PRIORITY (1…), then everything else. */
function offerRank(item: { id: string; loyalty: unknown }): number {
	if (item.loyalty) return 0;
	const p = SHOP_PRIORITY.indexOf(item.id);
	return p < 0 ? SHOP_PRIORITY.length + 1 : p + 1;
}

/**
 * The shop shows OFFER_COUNT items at a time: available items (not owned, unlocked), unlocked
 * NGO exclusives first, then the room's key pieces (SHOP_PRIORITY), then a stable per-user
 * order. Buying an item removes it, so the next item in the same order moves up and the other
 * offers stay.
 * With a `budget` (glimmers the user can spend), at least one offer is affordable whenever any
 * available item is: otherwise the last slot goes to the next affordable item in the same order.
 */
export function pickOffers<
	T extends { id: string; available: boolean; loyalty: unknown; price?: number }
>(items: T[], userId: string, count = OFFER_COUNT, budget?: number): T[] {
	const order = items
		.filter((i) => i.available)
		.map((i) => ({ i, rank: offerRank(i), h: hash(userId + ':' + i.id) }))
		.sort((a, b) => a.rank - b.rank || a.h - b.h || a.i.id.localeCompare(b.i.id))
		.map((x) => x.i);
	const offers = order.slice(0, count);
	const affordable = (i: T) => (i.price ?? Infinity) <= budget!;
	if (budget != null && offers.length && !offers.some(affordable)) {
		const cheap = order.slice(count).find(affordable);
		if (cheap) offers[offers.length - 1] = cheap;
	}
	return offers;
}

/** UI name of the in-app currency (internally "tokens"): "1 glimmer", "12 glimmers". */
export const glimmers = (n: number) => `${n} glimmer${n === 1 ? '' : 's'}`;

// ---- Upgrades ----

export const MAX_LEVEL = 3;
/** Price factor of the upgrade to level 2 and level 3, relative to the item's price. */
export const UPGRADE_FACTORS = [1.5, 2.5] as const;
/** Build period in days after reaching level 1 (purchase) and level 2 before the next upgrade. */
export const BUILD_DAYS = [3, 7] as const;

/** Highest level an item can reach, given its art per level (levels 1, 2, … without gaps). */
export function maxLevel(sprites: { level: number }[]): number {
	const levels = new Set(sprites.map((s) => s.level));
	let level = 1;
	while (level < MAX_LEVEL && levels.has(level + 1)) level++;
	return level;
}

export const upgradeCost = (price: number, toLevel: 2 | 3) =>
	Math.round(price * UPGRADE_FACTORS[toLevel - 2]);

export type UpgradeState = {
	level: number;
	maxLevel: number;
	/** null when fully upgraded. */
	next: {
		level: 2 | 3;
		cost: number;
		/** Virtual time (ms) when the build period ends. */
		readyAt: number;
		ready: boolean;
		/** Whole days left in the build period (0 when ready). */
		daysLeft: number;
		/** Length of the build period in days. */
		buildDays: number;
		/** How far the build period has progressed, 0–1. */
		progress: number;
	} | null;
};

export function upgradeState(
	o: { level: number; levelSince: number; price: number; maxLevel: number },
	virtualNowMs: number
): UpgradeState {
	const level = Math.max(1, Math.min(o.level, o.maxLevel));
	if (level >= o.maxLevel || level >= MAX_LEVEL) return { level, maxLevel: o.maxLevel, next: null };
	const to = (level + 1) as 2 | 3;
	const buildDays = BUILD_DAYS[level - 1];
	const readyAt = o.levelSince + buildDays * DAY_MS;
	const left = readyAt - virtualNowMs;
	return {
		level,
		maxLevel: o.maxLevel,
		next: {
			level: to,
			cost: upgradeCost(o.price, to),
			readyAt,
			ready: left <= 0,
			daysLeft: left <= 0 ? 0 : Math.ceil(left / DAY_MS),
			buildDays,
			progress: Math.min(1, Math.max(0, 1 - left / (buildDays * DAY_MS)))
		}
	};
}

// ---- Progress display ----

/**
 * Maps real progress (0–1) to how full a progress bar looks: it never looks empty (small base
 * value), moves quickly at first and slows down towards the end (ease-out), and only reaches 100 %
 * when the process is really done.
 */
export function displayProgress(progress: number, base = 0.06, almost = 0.97): number {
	const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
	if (p >= 1) return 1;
	const eased = 1 - (1 - p) ** 2;
	return Math.min(almost, base + (1 - base) * eased);
}

// ---- Signup bonus ----

/** The welcome gift is never smaller than this, so it always buys a first item. */
export const MIN_WELCOME_GIFT = 15;

/**
 * Welcome gift when giving starts for the first time: as many glimmers as the first monthly
 * amount (at least MIN_WELCOME_GIFT), on top of the monthly payouts (it does not replace them).
 * Never granted twice.
 */
export function signupBonus(
	user: { subscriptionStart: unknown; signupBonus: number },
	monthlyAmount: number
): number {
	if (user.signupBonus > 0 || user.subscriptionStart) return user.signupBonus;
	return Math.max(MIN_WELCOME_GIFT, Math.round(monthlyAmount));
}

/**
 * Converts donated cents into an NGO's impact unit (e.g. 40 € per stem cell donor registered).
 * `count` is the number of whole units, `progress` how far the next unit is funded (0..1).
 */
export function impactUnits(cents: number, centsPerUnit: number | null | undefined) {
	if (!centsPerUnit || centsPerUnit <= 0) return null;
	const units = Math.max(0, cents) / centsPerUnit;
	return { count: Math.floor(units), progress: units - Math.floor(units) };
}

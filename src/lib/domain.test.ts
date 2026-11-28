import { describe, expect, it } from 'vitest';
import {
	DAY_MS,
	clock,
	earnedTokens,
	impactUnits,
	loyaltyProgress,
	normalisePercents,
	pickOffers,
	displayProgress,
	signupBonus,
	MIN_WELCOME_GIFT,
	maxLevel,
	upgradeCost,
	upgradeState,
	rebalance,
	rebalanceLocked,
	shareStops,
	formatShare,
	nearestStop,
	splitDonation,
	wallet
} from './domain';

describe('clock', () => {
	it('starts in month 1, day 0', () => {
		expect(clock(0, 0)).toEqual({ elapsedDays: 0, currentMonth: 1, dayInMonth: 0 });
	});
	it('rolls over every 30 days', () => {
		expect(clock(0, 30 * DAY_MS)).toEqual({ elapsedDays: 30, currentMonth: 2, dayInMonth: 0 });
		expect(clock(0, 59 * DAY_MS + 5)).toEqual({ elapsedDays: 59, currentMonth: 2, dayInMonth: 29 });
	});
});

describe('splitDonation', () => {
	it('splits exactly', () => {
		const parts = splitDonation(25, [
			{ ngoId: 'a', percent: 40 },
			{ ngoId: 'b', percent: 30 },
			{ ngoId: 'c', percent: 30 }
		]);
		expect(parts).toEqual([
			{ ngoId: 'a', amountCents: 1000 },
			{ ngoId: 'b', amountCents: 750 },
			{ ngoId: 'c', amountCents: 750 }
		]);
	});
	it('keeps the total exact with odd splits', () => {
		const parts = splitDonation(10, [
			{ ngoId: 'a', percent: 33 },
			{ ngoId: 'b', percent: 33 },
			{ ngoId: 'c', percent: 33 }
		]);
		expect(parts.reduce((s, p) => s + p.amountCents, 0)).toBe(1000);
	});
	it('ignores zero allocations', () => {
		expect(splitDonation(10, [{ ngoId: 'a', percent: 0 }])).toEqual([]);
	});
});

describe('earnedTokens', () => {
	const months = new Map([
		[1, 3000],
		[2, 3000]
	]);
	it('drips daily, first day immediately', () => {
		expect(earnedTokens(new Map([[1, 3000]]), { currentMonth: 1, dayInMonth: 0 })).toBe(1);
		expect(earnedTokens(new Map([[1, 3000]]), { currentMonth: 1, dayInMonth: 14 })).toBe(15);
	});
	it('counts completed months in full', () => {
		expect(earnedTokens(months, { currentMonth: 2, dayInMonth: 9 })).toBe(40);
		expect(earnedTokens(months, { currentMonth: 3, dayInMonth: 0 })).toBe(60);
	});
	it('equals the donation after a full month (1 € = 1 token)', () => {
		expect(earnedTokens(new Map([[1, 2500]]), { currentMonth: 1, dayInMonth: 29 })).toBe(25);
	});
});

describe('wallet', () => {
	it('separates claimable and balance', () => {
		expect(wallet({ earned: 50, collected: 30, spent: 10 })).toEqual({
			claimable: 20,
			balance: 20,
			spendable: 40
		});
	});
});

describe('loyaltyProgress', () => {
	it('reports progress and unlock', () => {
		expect(loyaltyProgress(3, 5)).toEqual({ unlocked: false, remaining: 2, ratio: 0.6 });
		expect(loyaltyProgress(6, 5)).toEqual({ unlocked: true, remaining: 0, ratio: 1 });
	});
});

describe('normalisePercents', () => {
	it('sums to 100', () => {
		for (const v of [
			[1, 1, 1],
			[10, 20, 30, 40],
			[0, 0, 0, 0],
			[3, 0, 7]
		]) {
			expect(normalisePercents(v).reduce((s, x) => s + x, 0)).toBeCloseTo(100, 4);
		}
	});
});

describe('pickOffers', () => {
	const items = Array.from({ length: 12 }, (_, i) => ({
		id: `item-${i}`,
		available: i !== 3,
		loyalty: i === 7 || i === 9 ? {} : null
	}));
	it('offers five available items, exclusives first', () => {
		const offers = pickOffers(items, 'user-a');
		expect(offers).toHaveLength(5);
		expect(
			offers
				.slice(0, 2)
				.map((o) => o.id)
				.sort()
		).toEqual(['item-7', 'item-9']);
		expect(offers.some((o) => o.id === 'item-3')).toBe(false);
	});
	it('refills with the next item and keeps the others when one is bought', () => {
		const before = pickOffers(items, 'user-a');
		const bought = before[2];
		const after = pickOffers(
			items.map((i) => (i.id === bought.id ? { ...i, available: false } : i)),
			'user-a'
		);
		expect(after).toHaveLength(5);
		for (const o of before.filter((o) => o !== bought)) expect(after).toContainEqual(o);
		expect(after).not.toContainEqual(bought);
	});
	it('swaps in an affordable item when none of the offers is', () => {
		const priced = items.map((i, n) => ({ ...i, price: n === 11 ? 10 : 30 }));
		const offers = pickOffers(priced, 'user-a', 5, 12);
		expect(offers).toHaveLength(5);
		expect(offers.some((o) => o.id === 'item-11')).toBe(true);
		expect(pickOffers(priced, 'user-a', 5, 100)).toEqual(pickOffers(priced, 'user-a'));
	});
	it('puts fireplace, bed, table and record player right after the exclusives', () => {
		const withKey = [
			...items,
			...['record-player', 'table', 'bed', 'fireplace'].map((id) => ({
				id,
				available: true,
				loyalty: null
			}))
		];
		const offers = pickOffers(withKey, 'user-a').map((o) => o.id);
		expect(offers.slice(2)).toEqual(['fireplace', 'bed', 'table']);
		expect(
			pickOffers(withKey, 'user-a', 7)
				.map((o) => o.id)
				.slice(2, 6)
		).toEqual(['fireplace', 'bed', 'table', 'record-player']);
	});
	it('differs between users', () => {
		const a = pickOffers(items, 'user-a').map((o) => o.id);
		const b = pickOffers(items, 'user-b').map((o) => o.id);
		expect(a.slice(2)).not.toEqual(b.slice(2));
	});
});

describe('rebalance', () => {
	const total = (v: number[]) => v.reduce((s, x) => s + x, 0);
	it('keeps the moved share and adjusts the others proportionally', () => {
		expect(rebalance([50, 30, 20], 0, 60)).toEqual([60, 24, 16]);
	});
	it('always sums to 100', () => {
		for (const [shares, i, v] of [
			[[34, 33, 33], 1, 71],
			[[100, 0, 0], 0, 40],
			[[25, 25, 25, 25], 3, 100],
			[[10, 90], 1, 0]
		] as const) {
			const out = rebalance([...shares], i, v);
			expect(total(out)).toBeCloseTo(100, 4);
			expect(out[i]).toBe(v);
		}
	});
	it('splits evenly when the others are all 0', () => {
		expect(rebalance([100, 0, 0], 0, 40)).toEqual([40, 30, 30]);
	});
	it('keeps equal shares equal and drags back to the start', () => {
		const start = [25, 25, 25, 25];
		for (let v = 25; v <= 100; v++) {
			const out = rebalance(start, 0, v);
			expect(total(out)).toBeCloseTo(100, 4);
			expect(Math.max(...out.slice(1)) - Math.min(...out.slice(1))).toBeLessThanOrEqual(1);
		}
		expect(rebalance(start, 0, 25)).toEqual(start);
	});
	it('pins a single share to 100', () => {
		expect(rebalance([100], 0, 20)).toEqual([100]);
	});
});

describe('rebalanceLocked', () => {
	const total = (v: number[]) => v.reduce((s, x) => s + x, 0);
	it('lets the untouched shares split the rest evenly', () => {
		const out = rebalanceLocked([25, 25, 25, 25], 0, 50, []);
		for (const x of out.slice(1)) expect(x).toBeCloseTo(50 / 3, 5);
	});
	it('keeps shares that were already moved', () => {
		expect(rebalanceLocked([50, 17, 17, 16], 1, 30, [0])).toEqual([50, 30, 10, 10]);
	});
	it('takes from moved shares (oldest first) once the untouched ones are 0', () => {
		expect(rebalanceLocked([50, 30, 10, 10], 2, 70, [0, 1])).toEqual([0, 30, 70, 0]);
	});
	it('lets the least recently moved share give way when all were moved', () => {
		expect(rebalanceLocked([40, 30, 20, 10], 3, 20, [0, 1, 2])).toEqual([30, 30, 20, 20]);
	});
	it('always sums to 100', () => {
		for (const locked of [[], [1], [2, 1], [1, 2, 3]]) {
			for (let v = 0; v <= 100; v += 7) {
				const out = rebalanceLocked([10, 20, 30, 40], 0, v, locked);
				expect(total(out)).toBeCloseTo(100, 4);
				expect(out[0]).toBe(v);
				expect(Math.min(...out)).toBeGreaterThanOrEqual(0);
			}
		}
	});
});

describe('exact shares', () => {
	const third = 100 / 3;
	it('keeps even shares exactly even (12.5 %, 33.3 %)', () => {
		expect(normalisePercents(Array<number>(8).fill(0))).toEqual(Array(8).fill(12.5));
		for (const x of normalisePercents([0, 0, 0])) expect(x).toBeCloseTo(third, 5);
		const out = rebalanceLocked([25, 25, 25, 25], 0, 50, []);
		expect(out[0]).toBe(50);
		for (const x of out.slice(1)) expect(x).toBeCloseTo(50 / 3, 5);
		expect(rebalanceLocked([50, 50 / 3, 50 / 3, 50 / 3], 1, 25, [0])).toEqual([50, 25, 12.5, 12.5]);
	});
	it('shows at most one decimal', () => {
		expect(formatShare(50)).toBe('50%');
		expect(formatShare(12.5)).toBe('12.5%');
		expect(formatShare(third)).toBe('33.3%');
	});
});

describe('shareStops', () => {
	it('stops every 5 % and at the even shares', () => {
		const three = shareStops(3).map((x) => Math.round(x * 10) / 10);
		expect(three).toEqual(expect.arrayContaining([33.3, 50, 66.7]));
		expect(three).not.toContain(35);
		expect(three).not.toContain(65);
		expect(shareStops(4)).toEqual(shareStops(1));
		expect(shareStops(8)).toContain(12.5);
	});
	it('finds the closest stop', () => {
		const stops = shareStops(3);
		expect(stops[nearestStop(stops, 34)]).toBeCloseTo(100 / 3, 5);
		expect(stops[nearestStop(stops, 52)]).toBe(50);
	});
});

describe('upgrades', () => {
	const item = { price: 30, maxLevel: 3 };
	it('costs more each level', () => {
		expect(upgradeCost(30, 2)).toBe(45);
		expect(upgradeCost(30, 3)).toBe(75);
	});
	it('waits for the build period', () => {
		const s = upgradeState({ ...item, level: 1, levelSince: 0 }, 2.5 * DAY_MS);
		expect(s.next).toMatchObject({ level: 2, cost: 45, ready: false, daysLeft: 1, buildDays: 3 });
		expect(s.next?.progress).toBeCloseTo(2.5 / 3);
		const done = upgradeState({ ...item, level: 1, levelSince: 0 }, 4 * DAY_MS).next;
		expect(done).toMatchObject({ ready: true, daysLeft: 0, progress: 1 });
	});
	it('has a longer build period for level 3', () => {
		const s = upgradeState({ ...item, level: 2, levelSince: 0 }, 6 * DAY_MS);
		expect(s.next).toMatchObject({ level: 3, cost: 75, ready: false, daysLeft: 1 });
	});
	it('stops at the highest level', () => {
		expect(upgradeState({ ...item, level: 3, levelSince: 0 }, 99 * DAY_MS).next).toBeNull();
		expect(
			upgradeState({ ...item, maxLevel: 2, level: 2, levelSince: 0 }, 99 * DAY_MS).next
		).toBeNull();
	});
	it('derives the max level from the available art', () => {
		const at = (...levels: number[]) => levels.map((level) => ({ level }));
		expect(maxLevel(at(1))).toBe(1);
		expect(maxLevel(at(1, 2))).toBe(2);
		expect(maxLevel(at(1, 2, 3))).toBe(3);
		expect(maxLevel(at(1, 3))).toBe(1);
		expect(maxLevel(at(1, 2, 3, 4))).toBe(3);
	});
});

describe('displayProgress', () => {
	it('never looks empty', () => {
		expect(displayProgress(0)).toBeCloseTo(0.06);
		expect(displayProgress(-1)).toBeCloseTo(0.06);
		expect(displayProgress(NaN)).toBeCloseTo(0.06);
	});
	it('only looks full when done', () => {
		expect(displayProgress(1)).toBe(1);
		expect(displayProgress(0.999)).toBeLessThan(1);
		expect(displayProgress(0.99)).toBeLessThanOrEqual(0.97);
	});
	it('is monotonic and slows down towards the end', () => {
		const steps = [0, 0.25, 0.5, 0.75, 0.95].map((p) => displayProgress(p));
		for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
		expect(displayProgress(0.25) - displayProgress(0)).toBeGreaterThan(
			displayProgress(0.75) - displayProgress(0.5)
		);
	});
});

describe('signupBonus', () => {
	it('gives the first monthly amount when giving starts', () => {
		expect(signupBonus({ subscriptionStart: null, signupBonus: 0 }, 20)).toBe(20);
	});
	it('is never smaller than the minimum welcome gift', () => {
		expect(signupBonus({ subscriptionStart: null, signupBonus: 0 }, 5)).toBe(MIN_WELCOME_GIFT);
	});
	it('is granted only once', () => {
		expect(signupBonus({ subscriptionStart: null, signupBonus: 20 }, 50)).toBe(20);
		expect(signupBonus({ subscriptionStart: new Date(), signupBonus: 0 }, 50)).toBe(0);
	});
});

describe('impactUnits', () => {
	it('counts whole units and the progress towards the next one', () => {
		expect(impactUnits(10_000, 4000)).toEqual({ count: 2, progress: 0.5 });
	});
	it('reports progress before the first unit is funded', () => {
		expect(impactUnits(1000, 4000)).toEqual({ count: 0, progress: 0.25 });
	});
	it('returns null without a unit', () => {
		expect(impactUnits(1000, null)).toBeNull();
		expect(impactUnits(1000, 0)).toBeNull();
	});
});

import { asc, desc, eq, inArray, sum } from 'drizzle-orm';
import { DAY_MS, MONTH_DAYS, impactUnits, splitDonation } from '#lib/domain.js';
import { getAllocations, getRoomLayers, monthsPerNgo, newsSeenSince, userClock } from './account';
import { db, schema } from './db';
import type { User } from './db/schema';

export async function getImpact(user: User) {
	const c = userClock(user);
	const [months, allocs] = await Promise.all([monthsPerNgo(user.id), getAllocations(user.id)]);
	const ngoIds = [...new Set([...months.keys(), ...allocs.map((a) => a.ngoId)])];
	const nextGiftInDays = c ? MONTH_DAYS - c.dayInMonth : null;
	if (!ngoIds.length)
		return {
			totalCents: 0,
			monthsGiving: 0,
			monthlyAmount: user.monthlyAmount,
			nextGiftInDays,
			split: [],
			current: [],
			past: [],
			history: [],
			news: [],
			newsNgos: []
		};

	const [ngos, news, history] = await Promise.all([
		db.select().from(schema.ngo).where(inArray(schema.ngo.id, ngoIds)),
		db
			.select({ post: schema.newsPost })
			.from(schema.newsPost)
			.where(inArray(schema.newsPost.ngoId, ngoIds))
			.orderBy(desc(schema.newsPost.createdAt))
			.limit(30),
		db
			.select({
				month: schema.donation.monthIndex,
				ngoId: schema.donation.ngoId,
				cents: sum(schema.donation.amountCents).mapWith(Number)
			})
			.from(schema.donation)
			.where(eq(schema.donation.userId, user.id))
			.groupBy(schema.donation.monthIndex, schema.donation.ngoId)
			.orderBy(asc(schema.donation.monthIndex))
	]);

	const pct = new Map(allocs.map((a) => [a.ngoId, a.percent]));

	const rows = ngos
		.map((n) => {
			const m = months.get(n.id);
			const monthsSupported = m?.months ?? 0;
			const cents = m?.cents ?? 0;
			return {
				id: n.id,
				name: n.name,
				shortName: n.shortName,
				color: n.color,
				logoUrl: n.logoUrl,
				website: n.website,
				percent: pct.get(n.id) ?? 0,
				months: monthsSupported,
				cents,
				unit:
					n.impactCents && n.impactUnit
						? {
								one: n.impactUnitOne ?? n.impactUnit,
								many: n.impactUnit,
								source: n.impactSource
							}
						: null,
				impact: impactUnits(cents, n.impactCents)
			};
		})
		.sort((a, b) => b.percent - a.percent || b.cents - a.cents);
	const byId = new Map(rows.map((r) => [r.id, r]));

	// this month's gift, split like the donor's sliders
	const split = splitDonation(user.monthlyAmount, allocs).map((p) => {
		const ngo = byId.get(p.ngoId)!;
		return { id: ngo.id, shortName: ngo.shortName, color: ngo.color, cents: p.amountCents };
	});

	// monthly history (cumulative chart)
	const byMonth = new Map<number, { ngoId: string; cents: number }[]>();
	for (const h of history) {
		const list = byMonth.get(h.month) ?? [];
		list.push({ ngoId: h.ngoId, cents: h.cents });
		byMonth.set(h.month, list);
	}
	const start = user.subscriptionStart?.getTime() ?? Date.now();
	const historyRows = [...byMonth.entries()]
		.sort(([a], [b]) => a - b)
		.map(([month, parts]) => ({
			month,
			date: new Date(start + (month - 1) * MONTH_DAYS * DAY_MS),
			parts: parts.sort((a, b) => b.cents - a.cents)
		}));

	// news: flag posts published since the last visit, then mark everything as seen
	const seenAt = newsSeenSince(user).getTime();
	await db.update(schema.user).set({ newsSeenAt: new Date() }).where(eq(schema.user.id, user.id));
	const newsNgoIds = new Set(news.map((n) => n.post.ngoId));

	return {
		totalCents: rows.reduce((s, r) => s + r.cents, 0),
		monthsGiving: byMonth.size,
		monthlyAmount: user.monthlyAmount,
		nextGiftInDays,
		split,
		current: rows.filter((r) => r.percent > 0),
		past: rows.filter((r) => r.percent <= 0 && r.cents > 0),
		history: historyRows,
		news: news.map(({ post }) => {
			const ngo = byId.get(post.ngoId)!;
			return {
				...post,
				ngoName: ngo.shortName,
				ngoColor: ngo.color,
				ngoLogo: ngo.logoUrl,
				isNew: post.createdAt.getTime() > seenAt
			};
		}),
		newsNgos: rows
			.filter((r) => newsNgoIds.has(r.id))
			.map((r) => ({ id: r.id, shortName: r.shortName, color: r.color }))
	};
}

export async function getShare(user: User) {
	const [layers, months] = await Promise.all([getRoomLayers(user), monthsPerNgo(user.id)]);
	const ngos = months.size
		? await db
				.select({ id: schema.ngo.id, name: schema.ngo.shortName, color: schema.ngo.color })
				.from(schema.ngo)
				.where(inArray(schema.ngo.id, [...months.keys()]))
		: [];
	const cents = (id: string) => months.get(id)?.cents ?? 0;
	return {
		layers,
		stats: {
			name: user.name,
			totalCents: [...months.values()].reduce((s, m) => s + m.cents, 0),
			since: user.subscriptionStart?.getTime() ?? null,
			ngos: ngos
				.sort((a, b) => cents(b.id) - cents(a.id))
				.map((n) => ({ name: n.name, color: n.color }))
		}
	};
}

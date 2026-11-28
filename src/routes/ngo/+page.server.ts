import { and, count, countDistinct, eq, isNotNull, sql, sum } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { ngo } = await parent();
	const [[totals], [active], perDonor, [posts], [rewards]] = await Promise.all([
		db
			.select({
				cents: sum(schema.donation.amountCents).mapWith(Number),
				donors: countDistinct(schema.donation.userId)
			})
			.from(schema.donation)
			.where(eq(schema.donation.ngoId, ngo.id)),
		db
			.select({
				n: count(),
				avgPercent: sql<number>`avg(${schema.allocation.percent})`.mapWith(Number)
			})
			.from(schema.allocation)
			.where(eq(schema.allocation.ngoId, ngo.id)),
		db
			.select({ months: count() })
			.from(schema.donation)
			.where(eq(schema.donation.ngoId, ngo.id))
			.groupBy(schema.donation.userId),
		db.select({ n: count() }).from(schema.newsPost).where(eq(schema.newsPost.ngoId, ngo.id)),
		db
			.select({ n: count() })
			.from(schema.item)
			.where(and(eq(schema.item.ngoId, ngo.id), isNotNull(schema.item.requiredMonths)))
	]);
	const buckets = [
		{ label: '1–2 months', min: 1, max: 2 },
		{ label: '3–5 months', min: 3, max: 5 },
		{ label: '6–11 months', min: 6, max: 11 },
		{ label: '12+ months', min: 12, max: Infinity }
	].map((b) => ({
		...b,
		n: perDonor.filter((d) => d.months >= b.min && d.months <= b.max).length
	}));
	return {
		stats: {
			totalCents: totals?.cents ?? 0,
			donors: totals?.donors ?? 0,
			activeSupporters: active?.n ?? 0,
			posts: posts?.n ?? 0,
			rewards: rewards?.n ?? 0
		},
		buckets
	};
};

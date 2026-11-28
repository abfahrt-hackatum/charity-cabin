import { desc, inArray, isNotNull, and, eq } from 'drizzle-orm';
import { loyaltyProgress } from '#lib/domain.js';
import { getAllocations, monthsPerNgo } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user!;
	const [months, allocs] = await Promise.all([monthsPerNgo(user.id), getAllocations(user.id)]);
	const ngoIds = [...new Set([...months.keys(), ...allocs.map((a) => a.ngoId)])];
	if (!ngoIds.length) return { ngos: [], totalCents: 0, news: [] };

	const [ngos, exclusives, news] = await Promise.all([
		db.select().from(schema.ngo).where(inArray(schema.ngo.id, ngoIds)),
		db
			.select()
			.from(schema.item)
			.where(
				and(
					inArray(schema.item.ngoId, ngoIds),
					isNotNull(schema.item.requiredMonths),
					eq(schema.item.active, true)
				)
			),
		db
			.select({ post: schema.newsPost, ngoName: schema.ngo.shortName, ngoColor: schema.ngo.color })
			.from(schema.newsPost)
			.innerJoin(schema.ngo, eq(schema.ngo.id, schema.newsPost.ngoId))
			.where(inArray(schema.newsPost.ngoId, ngoIds))
			.orderBy(desc(schema.newsPost.createdAt))
			.limit(20)
	]);
	const pct = new Map(allocs.map((a) => [a.ngoId, a.percent]));
	const rows = ngos
		.map((n) => {
			const m = months.get(n.id);
			const monthsSupported = m?.months ?? 0;
			return {
				...n,
				percent: pct.get(n.id) ?? 0,
				months: monthsSupported,
				cents: m?.cents ?? 0,
				milestones: exclusives
					.filter((e) => e.ngoId === n.id)
					.sort((a, b) => (a.requiredMonths ?? 0) - (b.requiredMonths ?? 0))
					.map((e) => ({
						id: e.id,
						name: e.name,
						required: e.requiredMonths!,
						...loyaltyProgress(monthsSupported, e.requiredMonths!)
					}))
			};
		})
		.sort((a, b) => b.cents - a.cents);
	return {
		ngos: rows,
		totalCents: rows.reduce((s, r) => s + r.cents, 0),
		news: news.map((n) => ({ ...n.post, ngoName: n.ngoName, ngoColor: n.ngoColor }))
	};
};

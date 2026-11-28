import { error, fail } from '@sveltejs/kit';
import { asc, eq, inArray } from 'drizzle-orm';
import { normalisePercents } from '#lib/domain.js';
import { getAllocations } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const [allocations, ngos] = await Promise.all([
		getAllocations(locals.user!.id),
		db
			.select({ id: schema.ngo.id, shortName: schema.ngo.shortName, color: schema.ngo.color })
			.from(schema.ngo)
			.orderBy(asc(schema.ngo.shortName))
	]);
	return { allocations, ngos, email: locals.user!.email };
};

export const actions = {
	giving: async ({ request, locals }) => {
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
		await db.batch([
			db.delete(schema.allocation).where(eq(schema.allocation.userId, user.id)),
			db.insert(schema.allocation).values(rows),
			db.update(schema.user).set({ monthlyAmount: amount }).where(eq(schema.user.id, user.id))
		]);
		return { giving: true, saved: true };
	},
	time: async ({ request, locals }) => {
		const user = locals.user;
		if (!user) error(401);
		const days = Number((await request.formData()).get('days'));
		if (![1, 7, 30].includes(days)) return fail(400, { error: 'Invalid step.' });
		await db
			.update(schema.user)
			.set({ timeOffsetDays: user.timeOffsetDays + days })
			.where(eq(schema.user.id, user.id));
		return { skipped: days };
	}
} satisfies Actions;

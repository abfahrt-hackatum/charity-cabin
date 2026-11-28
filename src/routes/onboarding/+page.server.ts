import { error, fail, redirect } from '@sveltejs/kit';
import { asc, eq, inArray } from 'drizzle-orm';
import { normalisePercents, virtualNow } from '#lib/domain.js';
import { syncDonations } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user?.subscriptionStart) redirect(303, '/room');
	const [categories, ngos] = await Promise.all([
		db.select().from(schema.category).orderBy(asc(schema.category.sort)),
		db.select().from(schema.ngo).orderBy(asc(schema.ngo.name))
	]);
	return { categories, ngos, name: locals.user?.name ?? '' };
};

export const actions = {
	default: async ({ request, locals }) => {
		const user = locals.user;
		if (!user) error(401);
		const data = await request.formData();
		const ngoIds = data.getAll('ngo').map(String);
		const weights = data.getAll('weight').map(Number);
		const amount = Math.round(Number(data.get('amount')));

		if (!ngoIds.length || ngoIds.length > 4 || ngoIds.length !== weights.length)
			return fail(400, { error: 'Please choose up to four organisations.' });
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

		const start = new Date(virtualNow(user.timeOffsetDays));
		await db.batch([
			db.delete(schema.allocation).where(eq(schema.allocation.userId, user.id)),
			db.insert(schema.allocation).values(allocations),
			db
				.update(schema.user)
				.set({ monthlyAmount: amount, subscriptionStart: start })
				.where(eq(schema.user.id, user.id))
		]);
		await syncDonations({ ...user, monthlyAmount: amount, subscriptionStart: start });
		redirect(303, '/room?welcome');
	}
} satisfies Actions;

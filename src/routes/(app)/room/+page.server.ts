import { error, fail } from '@sveltejs/kit';
import { and, eq, sql } from 'drizzle-orm';
import { glimmers, virtualNow } from '#lib/domain.js';
import { getCatalog, getRoomLayers, getWallet, walletForSpending } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const [layers, catalog] = await Promise.all([
		getRoomLayers(locals.user!),
		getCatalog(locals.user!)
	]);
	// NGO exclusives the donor has unlocked but not bought yet: a badge on the Shop button
	const unlocked = catalog.filter(
		(i) => i.available && i.loyalty?.unlocked && i.loyalty.supporting
	).length;
	return { layers, unlocked };
};

export const actions = {
	collect: async ({ locals }) => {
		const user = locals.user;
		if (!user) error(401);
		const w = await getWallet(user);
		if (w.claimable <= 0) return { collected: 0 };
		await db
			.update(schema.user)
			.set({ tokensCollected: w.earned })
			.where(eq(schema.user.id, user.id));
		return { collected: w.claimable };
	},
	upgrade: async ({ locals, request }) => {
		const user = locals.user;
		if (!user) error(401);
		const itemId = (await request.formData()).get('item');
		const layer = (await getRoomLayers(user)).find((l) => l.id === itemId);
		const next = layer?.upgrade?.next;
		if (!layer || !next) return fail(400, { upgradeError: 'This item can’t be upgraded.' });
		if (!next.ready)
			return fail(400, { upgradeError: `Still building – ready in ${next.daysLeft} days.` });
		const { balance } = await walletForSpending(user, next.cost);
		if (balance < next.cost)
			return fail(400, { upgradeError: `You need ${glimmers(next.cost - balance)} more.` });
		// the level condition makes a double submit a no-op
		await db
			.update(schema.ownedItem)
			.set({
				level: next.level,
				levelSince: new Date(virtualNow(user.timeOffsetDays)),
				pricePaid: sql`${schema.ownedItem.pricePaid} + ${next.cost}`
			})
			.where(
				and(
					eq(schema.ownedItem.userId, user.id),
					eq(schema.ownedItem.itemId, layer.id),
					eq(schema.ownedItem.level, next.level - 1)
				)
			);
		return { upgraded: layer.id, level: next.level, name: layer.name };
	}
} satisfies Actions;

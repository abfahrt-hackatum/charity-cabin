import { error, fail, redirect } from '@sveltejs/kit';
import { getCatalog, getRoomLayers, walletForSpending } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import { glimmers, virtualNow } from '#lib/domain.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const user = locals.user!;
	const [catalog, layers] = await Promise.all([getCatalog(user), getRoomLayers(user)]);
	const item = catalog.find((i) => i.id === params.id);
	if (!item) error(404, 'Item not found');
	const parent = item.parentId ? catalog.find((i) => i.id === item.parentId) : undefined;
	return { item, layers, parentName: parent?.name ?? null };
};

export const actions = {
	buy: async ({ locals, params }) => {
		const user = locals.user;
		if (!user) error(401);
		const item = (await getCatalog(user)).find((i) => i.id === params.id);
		if (!item) error(404);
		if (item.owned) return fail(400, { error: 'This is already in your cabin.' });
		if (!item.available) return fail(400, { error: 'This item isn’t available yet.' });
		const { balance } = await walletForSpending(user, item.price);
		if (balance < item.price)
			return fail(400, { error: `You need ${glimmers(item.price - balance)} more.` });
		await db
			.insert(schema.ownedItem)
			.values({
				userId: user.id,
				itemId: item.id,
				pricePaid: item.price,
				levelSince: new Date(virtualNow(user.timeOffsetDays))
			})
			.onConflictDoNothing();
		redirect(303, `/room?placed=${encodeURIComponent(item.id)}`);
	}
} satisfies Actions;

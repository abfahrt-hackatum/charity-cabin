import { and, asc, count, eq, isNotNull } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
import { getSprites } from '#lib/server/account.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { ngo } = await parent();
	const items = await db
		.select({ item: schema.item, owners: count(schema.ownedItem.userId) })
		.from(schema.item)
		.leftJoin(schema.ownedItem, eq(schema.ownedItem.itemId, schema.item.id))
		.where(and(eq(schema.item.ngoId, ngo.id), isNotNull(schema.item.requiredMonths)))
		.groupBy(schema.item.id)
		.orderBy(asc(schema.item.requiredMonths));
	const sprites = await getSprites();
	return {
		items: items.map((r) => ({
			...r.item,
			url: sprites.get(r.item.id)?.[0]?.url ?? '',
			owners: r.owners
		}))
	};
};

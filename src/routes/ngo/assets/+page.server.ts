import { and, asc, count, eq, isNotNull } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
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
	return { items: items.map((r) => ({ ...r.item, owners: r.owners })) };
};

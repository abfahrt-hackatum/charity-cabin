import { desc, eq } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { ngo } = await parent();
	return {
		posts: await db
			.select()
			.from(schema.newsPost)
			.where(eq(schema.newsPost.ngoId, ngo.id))
			.orderBy(desc(schema.newsPost.createdAt))
	};
};

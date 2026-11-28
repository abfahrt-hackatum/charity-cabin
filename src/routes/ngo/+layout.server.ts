import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.user;
	if (!user || user.role !== 'ngo' || !user.ngoId) error(403, 'NGO accounts only');
	const [ngo] = await db.select().from(schema.ngo).where(eq(schema.ngo.id, user.ngoId));
	if (!ngo) error(404, 'NGO not found');
	return { ngo, userName: user.name };
};

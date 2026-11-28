import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { getRoomLayers, getWallet } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	return { layers: await getRoomLayers(locals.user!.id) };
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
	}
} satisfies Actions;

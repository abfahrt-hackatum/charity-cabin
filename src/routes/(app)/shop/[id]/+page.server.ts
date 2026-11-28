import { error, fail, redirect } from '@sveltejs/kit';
import { buyItem, getShopItem } from '#lib/server/donor-cabin.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => getShopItem(locals.user!, params.id);

export const actions = {
	buy: async ({ locals, params }) => {
		if (!locals.user) error(401);
		const result = await buyItem(locals.user, params.id);
		if ('error' in result) return fail(400, { error: result.error });
		redirect(303, `/room?placed=${encodeURIComponent(result.purchased)}`);
	}
} satisfies Actions;

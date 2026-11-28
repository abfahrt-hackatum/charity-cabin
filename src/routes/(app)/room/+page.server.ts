import { error, fail } from '@sveltejs/kit';
import { getRoomLayers } from '#lib/server/account.js';
import { collectGlimmers, unlockedRewards, upgradeItem } from '#lib/server/donor-cabin.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const [layers, unlocked] = await Promise.all([
		getRoomLayers(locals.user!),
		unlockedRewards(locals.user!)
	]);
	return { layers, unlocked };
};

export const actions = {
	collect: async ({ locals }) => {
		if (!locals.user) error(401);
		return await collectGlimmers(locals.user);
	},
	upgrade: async ({ locals, request }) => {
		if (!locals.user) error(401);
		const id = (await request.formData()).get('item');
		const result = await upgradeItem(locals.user, typeof id === 'string' ? id : '');
		return 'error' in result ? fail(400, { upgradeError: result.error }) : result;
	}
} satisfies Actions;

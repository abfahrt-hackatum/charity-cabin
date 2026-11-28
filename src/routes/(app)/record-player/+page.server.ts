import { error, fail, redirect } from '@sveltejs/kit';
import { RECORD_PLAYER_ID } from '#lib/cabin/canvas.js';
import { getVinylShelf } from '#lib/server/account.js';
import { buyVinyl, ownsPlayer, setPlaying } from '#lib/server/donor-cabin.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user!;
	if (!(await ownsPlayer(user))) redirect(303, `/shop/${RECORD_PLAYER_ID}`);
	return await getVinylShelf(user);
};

export const actions = {
	buy: async ({ locals, request }) => {
		if (!locals.user) error(401);
		const id = (await request.formData()).get('vinyl');
		const result = await buyVinyl(locals.user, typeof id === 'string' ? id : '');
		return 'error' in result ? fail(400, { error: result.error }) : result;
	},
	play: async ({ locals, request }) => {
		if (!locals.user) error(401);
		const id = (await request.formData()).get('vinyl');
		const result = await setPlaying(locals.user, typeof id === 'string' ? id : '');
		if ('error' in result) return fail(400, { error: result.error });
		redirect(303, `/room?vinyl=${encodeURIComponent(result.vinylId!)}`);
	},
	stop: async ({ locals }) => {
		if (!locals.user) error(401);
		await setPlaying(locals.user, null);
		return { stopped: true };
	}
} satisfies Actions;

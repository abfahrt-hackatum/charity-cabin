import { fail, redirect } from '@sveltejs/kit';
import { requireNgo } from '#lib/server/ngo.js';
import { savePost } from '#lib/server/ngo-studio.js';
import type { Actions } from './$types';

export const actions = {
	save: async ({ request, locals }) => {
		const { ngoId, userId } = requireNgo(locals);
		const result = await savePost(ngoId, userId, await request.formData());
		if ('error' in result) return fail(result.status ?? 400, { error: result.error });
		redirect(303, '/ngo/posts');
	}
} satisfies Actions;

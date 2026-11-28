import { fail, redirect } from '@sveltejs/kit';
import { requireNgo } from '#lib/server/ngo.js';
import { deletePost, getPost, savePost } from '#lib/server/ngo-studio.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => ({
	post: await getPost(requireNgo(locals).ngoId, params.id)
});

export const actions = {
	save: async ({ request, locals, params }) => {
		const { ngoId, userId } = requireNgo(locals);
		const result = await savePost(ngoId, userId, await request.formData(), params.id);
		if ('error' in result) return fail(result.status ?? 400, { error: result.error });
		redirect(303, '/ngo/posts');
	},
	delete: async ({ locals, params }) => {
		await deletePost(requireNgo(locals).ngoId, params.id);
		redirect(303, '/ngo/posts');
	}
} satisfies Actions;

import { fail, redirect } from '@sveltejs/kit';
import { getCatalogLayers } from '#lib/server/account.js';
import { requireNgo } from '#lib/server/ngo.js';
import { getAsset, saveAsset } from '#lib/server/ngo-studio.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const [asset, catalog] = await Promise.all([
		getAsset(requireNgo(locals).ngoId, params.id),
		getCatalogLayers()
	]);
	return { asset, catalog };
};

export const actions = {
	save: async ({ request, locals, params }) => {
		const result = await saveAsset(requireNgo(locals).ngoId, await request.formData(), params.id);
		if ('error' in result) return fail(result.status ?? 400, { error: result.error });
		redirect(303, '/ngo/assets');
	}
} satisfies Actions;

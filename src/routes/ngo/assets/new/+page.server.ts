import { fail, redirect } from '@sveltejs/kit';
import { getCatalogLayers } from '#lib/server/account.js';
import { requireNgo } from '#lib/server/ngo.js';
import { saveAsset } from '#lib/server/ngo-studio.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ catalog: await getCatalogLayers() });

export const actions = {
	save: async ({ request, locals }) => {
		const result = await saveAsset(requireNgo(locals).ngoId, await request.formData());
		if ('error' in result) return fail(result.status ?? 400, { error: result.error });
		redirect(303, '/ngo/assets');
	}
} satisfies Actions;

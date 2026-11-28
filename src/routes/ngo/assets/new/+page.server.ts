import { fail, redirect } from '@sveltejs/kit';
import { checkLayer, parseAssetForm, storeLevelLayers } from '#lib/server/assets.js';
import { db, schema } from '#lib/server/db/index.js';
import { storeUpload } from '#lib/server/media.js';
import { requireNgo } from '#lib/server/ngo.js';
import { getCatalogLayers } from '#lib/server/account.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ catalog: await getCatalogLayers() });

export const actions = {
	save: async ({ request, locals }) => {
		const { ngoId } = requireNgo(locals);
		const data = await request.formData();
		const fields = parseAssetForm(data);
		if ('error' in fields) return fail(400, { error: fields.error });
		const layerProblem = await checkLayer(data.get('layer'));
		if (layerProblem) return fail(400, { error: layerProblem });
		const layer = await storeUpload(data.get('layer'), `items/${ngoId}`, [
			'image/png',
			'image/svg+xml'
		]);
		if (!layer) return fail(400, { error: 'Please upload a room layer image.' });
		if ('error' in layer) return fail(400, { error: layer.error });
		const thumb = await storeUpload(data.get('thumb'), `items/${ngoId}`, [
			'image/png',
			'image/svg+xml',
			'image/webp'
		]);
		if (thumb && 'error' in thumb) return fail(400, { error: thumb.error });
		const levels = await storeLevelLayers(data, ngoId);
		if ('error' in levels) return fail(400, { error: levels.error });
		await db.insert(schema.item).values({
			...fields,
			...levels,
			ngoId,
			layerUrl: layer.url,
			thumbUrl: thumb?.url ?? null,
			sort: 1000
		});
		redirect(303, '/ngo/assets');
	}
} satisfies Actions;

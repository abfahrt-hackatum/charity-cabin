import { error, fail, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { checkLayer, parseAssetForm, storeLevelLayers } from '#lib/server/assets.js';
import { db, schema } from '#lib/server/db/index.js';
import { deleteUpload, storeUpload } from '#lib/server/media.js';
import { requireNgo } from '#lib/server/ngo.js';
import { getCatalogLayers } from '#lib/server/account.js';
import type { Actions, PageServerLoad } from './$types';

async function getAsset(id: string, ngoId: string) {
	const [item] = await db
		.select()
		.from(schema.item)
		.where(and(eq(schema.item.id, id), eq(schema.item.ngoId, ngoId)));
	if (!item) error(404, 'Reward not found');
	return item;
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const [asset, catalog] = await Promise.all([
		getAsset(params.id, requireNgo(locals).ngoId),
		getCatalogLayers()
	]);
	return { asset, catalog };
};

export const actions = {
	save: async ({ request, locals, params }) => {
		const { ngoId } = requireNgo(locals);
		const asset = await getAsset(params.id, ngoId);
		const data = await request.formData();
		const fields = parseAssetForm(data);
		if ('error' in fields) return fail(400, { error: fields.error });
		const layerProblem = await checkLayer(data.get('layer'));
		if (layerProblem) return fail(400, { error: layerProblem });
		const layer = await storeUpload(data.get('layer'), `items/${ngoId}`, [
			'image/png',
			'image/svg+xml'
		]);
		if (layer && 'error' in layer) return fail(400, { error: layer.error });
		const thumb = await storeUpload(data.get('thumb'), `items/${ngoId}`, [
			'image/png',
			'image/svg+xml',
			'image/webp'
		]);
		if (thumb && 'error' in thumb) return fail(400, { error: thumb.error });
		const levels = await storeLevelLayers(data, ngoId, asset);
		if ('error' in levels) return fail(400, { error: levels.error });

		let { layerUrl, thumbUrl } = asset;
		if (layer) {
			await deleteUpload(layerUrl);
			layerUrl = layer.url;
		}
		if (thumb || data.get('removeThumb')) {
			await deleteUpload(thumbUrl);
			thumbUrl = thumb?.url ?? null;
		}
		await db
			.update(schema.item)
			.set({ ...fields, ...levels, layerUrl, thumbUrl })
			.where(eq(schema.item.id, asset.id));
		redirect(303, '/ngo/assets');
	}
} satisfies Actions;

import { fail, redirect } from '@sveltejs/kit';
import { parseAssetForm, saveSprites, storeSprites } from '#lib/server/assets.js';
import { db, schema } from '#lib/server/db/index.js';
import { deleteUpload, storeUpload } from '#lib/server/media.js';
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
		const thumb = await storeUpload(data.get('thumb'), `items/${ngoId}`, [
			'image/png',
			'image/svg+xml',
			'image/webp'
		]);
		if (thumb && 'error' in thumb) return fail(400, { error: thumb.error });
		const art = await storeSprites(data, ngoId);
		if ('error' in art) {
			await deleteUpload(thumb?.url);
			return fail(400, { error: art.error });
		}
		const [item] = await db
			.insert(schema.item)
			.values({ ...fields, ngoId, thumbUrl: thumb?.url ?? null, sort: 1000 })
			.returning({ id: schema.item.id });
		await saveSprites(item.id, art.sprites, art.replaced);
		redirect(303, '/ngo/assets');
	}
} satisfies Actions;

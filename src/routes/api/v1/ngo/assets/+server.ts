import { getCatalogLayers } from '#lib/server/account.js';
import { endpoint, multipart, reject } from '#lib/server/api.js';
import { ngoAccount } from '#lib/server/api-ngo.js';
import { getAssets, saveAsset } from '#lib/server/ngo-studio.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const { ngoId } = ngoAccount(locals);
	const [assets, catalog] = await Promise.all([getAssets(ngoId), getCatalogLayers()]);
	return { ...assets, catalog };
});

export const POST: RequestHandler = endpoint(async ({ locals, request }) => {
	const { ngoId } = ngoAccount(locals);
	const result = await saveAsset(ngoId, await multipart(request));
	if ('error' in result) reject(result.status ?? 400, result.error);
	return { ...result, catalog: await getCatalogLayers() };
}, 201);

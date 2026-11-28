import { getCatalogLayers } from '#lib/server/account.js';
import { endpoint, multipart, reject } from '#lib/server/api.js';
import { ngoAccount } from '#lib/server/api-ngo.js';
import { getAsset, saveAsset } from '#lib/server/ngo-studio.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals, params }) => {
	const { ngoId } = ngoAccount(locals);
	const [asset, catalog] = await Promise.all([getAsset(ngoId, params.id), getCatalogLayers()]);
	return { asset, catalog };
});

export const PUT: RequestHandler = endpoint(async ({ locals, params, request }) => {
	const { ngoId } = ngoAccount(locals);
	const result = await saveAsset(ngoId, await multipart(request), params.id);
	if ('error' in result) reject(result.status ?? 400, result.error);
	return { ...result, catalog: await getCatalogLayers() };
});

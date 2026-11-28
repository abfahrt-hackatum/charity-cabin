import { endpoint, multipart, reject } from '#lib/server/api.js';
import { ngoAccount, postDto } from '#lib/server/api-ngo.js';
import { deletePost, getPost, savePost } from '#lib/server/ngo-studio.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals, params }) => ({
	post: postDto(await getPost(ngoAccount(locals).ngoId, params.id))
}));

export const PUT: RequestHandler = endpoint(async ({ locals, params, request }) => {
	const { ngoId, userId } = ngoAccount(locals);
	const result = await savePost(ngoId, userId, await multipart(request), params.id);
	if ('error' in result) reject(result.status ?? 400, result.error);
	return { post: postDto(result.post) };
});

export const DELETE: RequestHandler = endpoint(async ({ locals, params }) => {
	await deletePost(ngoAccount(locals).ngoId, params.id);
}, 204);

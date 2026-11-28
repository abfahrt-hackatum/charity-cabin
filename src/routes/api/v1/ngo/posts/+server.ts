import { endpoint, multipart, reject } from '#lib/server/api.js';
import { ngoAccount, postDto, postPage } from '#lib/server/api-ngo.js';
import { getPosts, savePost } from '#lib/server/ngo-studio.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals, url }) => {
	const { ngoId } = ngoAccount(locals);
	const { limit, offset } = postPage(url);
	const posts = await getPosts(ngoId, { limit: limit + 1, offset });
	return { posts: posts.slice(0, limit).map(postDto), hasMore: posts.length > limit };
});

export const POST: RequestHandler = endpoint(async ({ locals, request }) => {
	const { ngoId, userId } = ngoAccount(locals);
	const result = await savePost(ngoId, userId, await multipart(request));
	if ('error' in result) reject(result.status ?? 400, result.error);
	return { post: postDto(result.post) };
}, 201);

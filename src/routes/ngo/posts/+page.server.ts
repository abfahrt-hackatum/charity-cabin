import { getPosts } from '#lib/server/ngo-studio.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => ({
	posts: await getPosts((await parent()).ngo.id)
});

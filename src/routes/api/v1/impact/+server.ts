import { donor, endpoint } from '#lib/server/api.js';
import { syncDonations } from '#lib/server/account.js';
import { getImpact } from '#lib/server/donor-reporting.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals);
	await syncDonations(user);
	const data = await getImpact(user);
	return {
		...data,
		news: data.news.map((post) => {
			const publicPost = { ...post };
			Reflect.deleteProperty(publicPost, 'authorId');
			return publicPost;
		})
	};
});

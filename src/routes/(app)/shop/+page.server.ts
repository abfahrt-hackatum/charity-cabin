import { getShop } from '#lib/server/donor-cabin.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { offers, rewards } = await getShop(locals.user!);
	return { offers, rewards };
};

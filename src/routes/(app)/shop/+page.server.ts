import { getOffers } from '#lib/server/account.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	return { offers: await getOffers(locals.user!) };
};

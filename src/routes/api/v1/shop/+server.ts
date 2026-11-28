import { donor, endpoint } from '#lib/server/api.js';
import { syncDonations } from '#lib/server/account.js';
import { getShop } from '#lib/server/donor-cabin.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals);
	await syncDonations(user);
	return await getShop(user);
});

import { donor, endpoint } from '#lib/server/api.js';
import { syncDonations } from '#lib/server/account.js';
import { getShare } from '#lib/server/donor-reporting.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals);
	await syncDonations(user);
	return await getShare(user);
});

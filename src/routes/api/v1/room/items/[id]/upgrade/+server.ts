import { donor, endpoint, reject } from '#lib/server/api.js';
import { syncDonations } from '#lib/server/account.js';
import { upgradeItem } from '#lib/server/donor-cabin.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = endpoint(async ({ params, locals }) => {
	const user = donor(locals);
	await syncDonations(user);
	const result = await upgradeItem(user, params.id);
	if ('error' in result) reject(409, result.error);
	return result;
});

import { donor, endpoint } from '#lib/server/api.js';
import { syncDonations } from '#lib/server/account.js';
import { collectGlimmers } from '#lib/server/donor-cabin.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals);
	await syncDonations(user);
	return await collectGlimmers(user);
});

import { donor, endpoint, reject } from '#lib/server/api.js';
import { getVinylShelf, getWallet, syncDonations } from '#lib/server/account.js';
import { ownsPlayer } from '#lib/server/donor-cabin.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals);
	if (!(await ownsPlayer(user)))
		reject(409, 'You need the record player first.', 'record_player_required');
	await syncDonations(user);
	const [shelf, wallet] = await Promise.all([getVinylShelf(user), getWallet(user)]);
	return { ...shelf, wallet };
});

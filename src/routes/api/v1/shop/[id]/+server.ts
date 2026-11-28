import { donor, endpoint } from '#lib/server/api.js';
import { getWallet, syncDonations } from '#lib/server/account.js';
import { getShopItem } from '#lib/server/donor-cabin.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ params, locals }) => {
	const user = donor(locals);
	await syncDonations(user);
	const [preview, wallet] = await Promise.all([getShopItem(user, params.id), getWallet(user)]);
	return { ...preview, wallet, monthlyAmount: user.monthlyAmount };
});

import { donor, endpoint } from '#lib/server/api.js';
import { getWallet, syncDonations, userClock } from '#lib/server/account.js';
import { getRoom } from '#lib/server/donor-cabin.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals);
	await syncDonations(user);
	const [{ layers, unreadNews }, wallet] = await Promise.all([getRoom(user), getWallet(user)]);
	return {
		layers,
		unreadNews,
		wallet,
		clock: userClock(user),
		user: {
			name: user.name,
			monthlyAmount: user.monthlyAmount,
			signupBonus: user.signupBonus,
			timeOffsetDays: user.timeOffsetDays
		}
	};
});

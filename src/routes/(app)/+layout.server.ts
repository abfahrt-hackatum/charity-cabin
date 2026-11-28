import { error } from '@sveltejs/kit';
import { getWallet, userClock } from '#lib/server/account.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, depends }) => {
	depends('app:wallet');
	const user = locals.user;
	if (!user) error(401);
	const wallet = await getWallet(user);
	return {
		user: {
			name: user.name,
			monthlyAmount: user.monthlyAmount,
			signupBonus: user.signupBonus,
			timeOffsetDays: user.timeOffsetDays
		},
		clock: userClock(user),
		wallet
	};
};

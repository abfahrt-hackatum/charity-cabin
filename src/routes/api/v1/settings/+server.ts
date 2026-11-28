import { donor, endpoint, reject } from '#lib/server/api.js';
import { givingBody } from '#lib/server/api-giving.js';
import { editGiving, getSettings } from '#lib/server/donor-giving.js';
import { nativeCheckout } from '#lib/server/native-checkout.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals);
	return {
		...(await getSettings(user)),
		monthlyAmount: user.monthlyAmount,
		timeOffsetDays: user.timeOffsetDays
	};
});

export const PUT: RequestHandler = endpoint(async ({ locals, request }) => {
	const user = donor(locals);
	const giving = await givingBody(request);
	if (giving.skip && user.stripeSubscriptionId)
		reject(409, 'Use the payment flow to change a live subscription.');
	const result = await editGiving(user, giving, nativeCheckout('settings'));
	if ('error' in result) reject(result.status, result.error);
	return result;
});

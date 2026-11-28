import { donor, endpoint, reject } from '#lib/server/api.js';
import { givingBody } from '#lib/server/api-giving.js';
import { getOnboarding, startGiving } from '#lib/server/donor-giving.js';
import { nativeCheckout } from '#lib/server/native-checkout.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(({ locals }) => getOnboarding(donor(locals, false)));

export const POST: RequestHandler = endpoint(async ({ locals, request }) => {
	const user = donor(locals, false);
	const result = await startGiving(user, await givingBody(request), nativeCheckout('onboarding'));
	if ('error' in result) reject(result.status, result.error);
	return result;
});

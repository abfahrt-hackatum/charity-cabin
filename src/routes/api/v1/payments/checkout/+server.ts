import { donor, endpoint, reject } from '#lib/server/api.js';
import { nativeCheckoutStatus } from '#lib/server/native-checkout.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const user = donor(locals, false);
	try {
		return await nativeCheckoutStatus(user);
	} catch {
		reject(502, 'Payment status is unavailable. Please try again.');
	}
});

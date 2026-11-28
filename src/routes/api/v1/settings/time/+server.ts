import { donor, endpoint, jsonObject, reject } from '#lib/server/api.js';
import { advanceTime } from '#lib/server/donor-giving.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = endpoint(async ({ locals, request }) => {
	const user = donor(locals);
	const { days } = await jsonObject(request);
	if (typeof days !== 'number') reject(400, 'Invalid step.');
	const result = await advanceTime(user, days);
	if ('error' in result) reject(result.status, result.error);
	return result;
});

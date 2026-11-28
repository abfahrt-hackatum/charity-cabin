import { donor, endpoint, jsonObject, reject } from '#lib/server/api.js';
import { ownsPlayer, setPlaying } from '#lib/server/donor-cabin.js';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = endpoint(async ({ request, locals }) => {
	const user = donor(locals);
	if (!(await ownsPlayer(user)))
		reject(409, 'You need the record player first.', 'record_player_required');
	const { vinylId } = await jsonObject(request);
	if (vinylId !== null && (typeof vinylId !== 'string' || !vinylId || vinylId.length > 100))
		reject(400, 'Invalid vinylId.');
	const result = await setPlaying(user, vinylId);
	if ('error' in result) reject(409, result.error);
	return result;
});

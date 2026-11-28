import { authUser, endpoint, publicUser } from '#lib/server/api.js';
import { revokeSession } from '#lib/server/auth.js';
import { nativeToken } from '#lib/server/native-auth.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(({ locals }) => ({
	user: publicUser(authUser(locals)),
	expiresAt: locals.session!.expiresAt
}));

export const DELETE: RequestHandler = endpoint(async ({ request }) => {
	const token = nativeToken(request);
	if (token) await revokeSession(token);
}, 204);

import { endpoint, jsonObject, publicUser, reject, stringField } from '#lib/server/api.js';
import { issueSession } from '#lib/server/auth.js';
import { authenticate, normaliseEmail } from '#lib/server/credentials.js';
import { authAddress, limitAuth } from '#lib/server/native-auth.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = endpoint(async (event) => {
	const data = await jsonObject(event.request);
	const email = normaliseEmail(stringField(data, 'email', 254));
	const password = stringField(data, 'password', 256);
	if (!email || !password) reject(400, 'Please enter your email and password.');
	await limitAuth('login', authAddress(event), email);
	const user = await authenticate(email, password);
	if (!user) reject(401, 'That email and password don’t match.', 'invalid_credentials');
	return { ...(await issueSession(user.id, true)), user: publicUser(user) };
});

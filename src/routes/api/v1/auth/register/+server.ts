import { endpoint, jsonObject, publicUser, reject, stringField } from '#lib/server/api.js';
import { issueSession } from '#lib/server/auth.js';
import { normaliseEmail, registerDonor } from '#lib/server/credentials.js';
import { authAddress, limitAuth } from '#lib/server/native-auth.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = endpoint(async (event) => {
	const data = await jsonObject(event.request);
	const name = stringField(data, 'name', 40);
	const email = normaliseEmail(stringField(data, 'email', 254));
	const password = stringField(data, 'password', 256);
	await limitAuth('register', authAddress(event), email);
	const result = await registerDonor(name, email, password);
	if (!result.user) reject(result.code === 'email_exists' ? 409 : 400, result.message, result.code);
	return { ...(await issueSession(result.user.id, true)), user: publicUser(result.user) };
}, 201);

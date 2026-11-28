import { redirect } from '@sveltejs/kit';
import { createSession } from '#lib/server/auth.js';
import { db, schema } from '#lib/server/db/index.js';
import { hashPassword } from '#lib/server/password.js';
import { pitchEnabled } from '#lib/server/pitch.js';
import type { RequestHandler } from './$types';

/**
 * Target of the QR code on the pitch's last slide: every visitor gets their own guest cabin and
 * is signed in right away, so nobody in the audience has to register or log in. A visitor who
 * already has a cabin in this browser simply returns to it. Only where payments are skippable
 * (demo); elsewhere it is the normal sign up.
 */
export const GET: RequestHandler = async ({ locals, cookies, url }) => {
	if (locals.user) redirect(303, '/');
	if (!pitchEnabled()) redirect(303, '/register');

	const id = crypto.randomUUID();
	await db.insert(schema.user).values({
		id,
		email: `guest-${id.slice(0, 8)}@charitycabin.app`,
		name: 'Guest',
		// nobody logs in with a password: the session cookie is the account
		passwordHash: await hashPassword(crypto.randomUUID())
	});
	await createSession(cookies, id, url.protocol === 'https:');
	redirect(303, '/onboarding');
};

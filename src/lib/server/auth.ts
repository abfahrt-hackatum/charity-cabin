import type { Cookies } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db, schema } from './db';

export const SESSION_COOKIE = 'cc_session';
const DAY = 86_400_000;
const SESSION_DAYS = 30;

const hex = (buf: ArrayBuffer) =>
	[...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function sha256(token: string) {
	return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}

function newToken() {
	const bytes = crypto.getRandomValues(new Uint8Array(24));
	return btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replaceAll('=', '');
}

export async function issueSession(userId: string, native = false) {
	const token = (native ? 'nat_' : '') + newToken();
	const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
	await db.insert(schema.session).values({ id: await sha256(token), userId, expiresAt });
	return { token, expiresAt };
}

export async function createSession(cookies: Cookies, userId: string, secure: boolean) {
	const { token, expiresAt } = await issueSession(userId);
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		expires: expiresAt
	});
}

export async function validateSession(token: string) {
	const id = await sha256(token);
	const [row] = await db
		.select({ user: schema.user, session: schema.session })
		.from(schema.session)
		.innerJoin(schema.user, eq(schema.session.userId, schema.user.id))
		.where(eq(schema.session.id, id));
	if (!row) return null;
	const now = Date.now();
	if (row.session.expiresAt.getTime() < now) {
		await db.delete(schema.session).where(eq(schema.session.id, id));
		return null;
	}
	// sliding expiry
	if (row.session.expiresAt.getTime() - now < (SESSION_DAYS / 2) * DAY) {
		row.session.expiresAt = new Date(now + SESSION_DAYS * DAY);
		await db
			.update(schema.session)
			.set({ expiresAt: row.session.expiresAt })
			.where(eq(schema.session.id, id));
	}
	return row;
}

export async function revokeSession(token: string) {
	await db.delete(schema.session).where(eq(schema.session.id, await sha256(token)));
}

export async function invalidateSession(cookies: Cookies) {
	const token = cookies.get(SESSION_COOKIE);
	if (token && !token.startsWith('nat_')) await revokeSession(token);
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

import { env } from 'cloudflare:workers';
import type { RequestEvent } from '@sveltejs/kit';
import { error } from '@sveltejs/kit';
import { sha256 } from './auth';
import { apiError } from './api';

const WINDOW_MS = 15 * 60 * 1000;
const NATIVE_TOKEN = /^nat_[A-Za-z0-9_-]{32}$/;

export function nativeToken(request: Request) {
	const header = request.headers.get('authorization');
	const [scheme, token, extra] = header?.split(' ') ?? [];
	return scheme?.toLowerCase() === 'bearer' && !extra && NATIVE_TOKEN.test(token ?? '')
		? token
		: null;
}

export function nativeTransport(url: URL) {
	if (url.protocol !== 'https:' && String(env.NATIVE_ALLOW_INSECURE_HTTP) !== 'true')
		return apiError(403, 'The API requires HTTPS.');
	return null;
}

/** Count in D1, shared across workers. Only hashed client/address keys are retained. */
export async function limitAuth(kind: 'login' | 'register', address: string, email: string) {
	const window = Math.floor(Date.now() / WINDOW_MS);
	const client = await sha256(`${kind}:client:${address}`);
	const identity = await sha256(`${kind}:account:${email}`);
	const increment = (key: string) =>
		env.DB.prepare(
			'INSERT INTO native_auth_rate_limit(key, window, attempts) VALUES (?, ?, 1) ' +
				'ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN window = excluded.window THEN attempts + 1 ELSE 1 END, ' +
				'window = excluded.window RETURNING attempts'
		).bind(key, window);
	const [byClient, byIdentity] = await env.DB.batch<{ attempts: number }>([
		increment(client),
		increment(identity),
		env.DB.prepare('DELETE FROM native_auth_rate_limit WHERE window < ?').bind(window - 1)
	]);
	if (
		(byClient.results[0]?.attempts ?? 0) > (kind === 'login' ? 30 : 8) ||
		(byIdentity.results[0]?.attempts ?? 0) > (kind === 'login' ? 15 : 5)
	)
		error(429, 'Too many attempts. Try again in 15 minutes.');
}

export const authAddress = (event: RequestEvent) => {
	try {
		return event.getClientAddress();
	} catch {
		return 'unavailable';
	}
};

import { env } from 'cloudflare:workers';
import { endpoint, reject } from '#lib/server/api.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async () => {
	try {
		await env.DB.prepare('SELECT 1 FROM native_auth_rate_limit LIMIT 1').all();
	} catch {
		reject(503, 'The database is unavailable.');
	}
	return { status: 'ok' };
});

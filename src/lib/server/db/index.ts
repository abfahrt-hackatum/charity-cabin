import { env } from 'cloudflare:workers';
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from './schema';

type DB = DrizzleD1Database<typeof schema>;
let instance: DB | undefined;

/**
 * Drizzle client for the D1 binding. Created lazily on first use, because bindings must not be
 * touched at import time (SvelteKit imports server modules during build analysis).
 */
export const db = new Proxy({} as DB, {
	get(_, prop) {
		instance ??= drizzle(env.DB, { schema });
		const value: unknown = Reflect.get(instance, prop);
		return typeof value === 'function'
			? (value as (...a: unknown[]) => unknown).bind(instance)
			: value;
	}
});

export { schema };

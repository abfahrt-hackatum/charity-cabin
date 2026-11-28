import { error, json } from '@sveltejs/kit';
import { like } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
import { pitchEnabled } from '#lib/server/pitch.js';
import type { RequestHandler } from './$types';

/**
 * Speaker view readiness check: proves the server and database answer (the view measures the
 * round trip) and lists the uploaded media the demo can show, so the service worker can keep
 * them on the device before the talk.
 */
export const GET: RequestHandler = async () => {
	if (!pitchEnabled()) error(404);
	const started = Date.now();
	const [sprites, items, news, ngos] = await Promise.all([
		db
			.select({ url: schema.itemSprite.url })
			.from(schema.itemSprite)
			.where(like(schema.itemSprite.url, '/media/%')),
		db
			.select({ url: schema.item.thumbUrl })
			.from(schema.item)
			.where(like(schema.item.thumbUrl, '/media/%')),
		db
			.select({ url: schema.newsPost.imageUrl })
			.from(schema.newsPost)
			.where(like(schema.newsPost.imageUrl, '/media/%')),
		db
			.select({ url: schema.ngo.logoUrl })
			.from(schema.ngo)
			.where(like(schema.ngo.logoUrl, '/media/%'))
	]);
	const media = [...new Set([...sprites, ...items, ...news, ...ngos].map((r) => r.url!))];
	return json(
		{ ok: true, dbMs: Date.now() - started, media },
		{ headers: { 'cache-control': 'no-store' } }
	);
};

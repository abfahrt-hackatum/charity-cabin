import { asc } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
import { pitchEnabled } from '#lib/server/pitch.js';
import type { PageServerLoad } from './$types';

/** Live data for the slides, so they follow the app (NGOs, causes) without editing the deck. */
export const load: PageServerLoad = async ({ url }) => {
	const [ngos, categories] = await Promise.all([
		db
			.select({
				id: schema.ngo.id,
				name: schema.ngo.shortName,
				logoUrl: schema.ngo.logoUrl,
				color: schema.ngo.color
			})
			.from(schema.ngo)
			.orderBy(asc(schema.ngo.sort), asc(schema.ngo.shortName)),
		db.select({ id: schema.category.id }).from(schema.category)
	]);
	return {
		ngos,
		causeCount: categories.length,
		demo: pitchEnabled(),
		host: url.host
	};
};

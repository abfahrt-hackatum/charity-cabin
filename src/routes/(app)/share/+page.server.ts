import { inArray } from 'drizzle-orm';
import { getRoomLayers, monthsPerNgo } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user!;
	const [layers, months] = await Promise.all([getRoomLayers(user), monthsPerNgo(user.id)]);
	const ngos = months.size
		? await db
				.select({ id: schema.ngo.id, name: schema.ngo.shortName, color: schema.ngo.color })
				.from(schema.ngo)
				.where(inArray(schema.ngo.id, [...months.keys()]))
		: [];
	const cents = (id: string) => months.get(id)?.cents ?? 0;
	return {
		layers,
		stats: {
			name: user.name,
			totalCents: [...months.values()].reduce((s, m) => s + m.cents, 0),
			since: user.subscriptionStart?.getTime() ?? null,
			ngos: ngos
				.sort((a, b) => cents(b.id) - cents(a.id))
				.map((n) => ({ name: n.name, color: n.color }))
		}
	};
};

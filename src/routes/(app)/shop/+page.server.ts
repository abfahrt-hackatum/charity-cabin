import { pickOffers } from '#lib/domain.js';
import { getCatalog } from '#lib/server/account.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const catalog = await getCatalog(locals.user!);
	// NGO-exclusive loyalty items: unlocked and not yet bought first, then the closest goals
	const rewards = catalog
		.filter((i) => i.loyalty)
		.map((i) => ({
			id: i.id,
			name: i.name,
			layerUrl: i.layerUrl,
			thumbUrl: i.thumbUrl,
			boxX: i.boxX,
			boxY: i.boxY,
			boxW: i.boxW,
			boxH: i.boxH,
			owned: i.owned,
			loyalty: i.loyalty!
		}))
		.sort(
			(a, b) =>
				Number(a.owned) - Number(b.owned) ||
				a.loyalty.remaining - b.loyalty.remaining ||
				a.name.localeCompare(b.name)
		);
	return { offers: pickOffers(catalog, locals.user!.id), rewards };
};

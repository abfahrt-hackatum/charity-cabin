import { getAssets } from '#lib/server/ngo-studio.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => getAssets((await parent()).ngo.id);

import { requireNgo } from '#lib/server/ngo.js';
import { getNgo } from '#lib/server/ngo-studio.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => ({
	ngo: await getNgo(requireNgo(locals).ngoId),
	userName: locals.user!.name
});

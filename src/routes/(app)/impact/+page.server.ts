import { getImpact } from '#lib/server/donor-reporting.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => getImpact(locals.user!);

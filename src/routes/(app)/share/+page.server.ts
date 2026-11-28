import { getShare } from '#lib/server/donor-reporting.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => getShare(locals.user!);

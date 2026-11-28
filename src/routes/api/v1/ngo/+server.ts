import { endpoint } from '#lib/server/api.js';
import { ngoAccount } from '#lib/server/api-ngo.js';
import { getNgo, studioDashboard } from '#lib/server/ngo-studio.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = endpoint(async ({ locals }) => {
	const { ngoId } = ngoAccount(locals);
	const [ngo, report] = await Promise.all([getNgo(ngoId), studioDashboard(ngoId)]);
	return { ngo, ...report };
});

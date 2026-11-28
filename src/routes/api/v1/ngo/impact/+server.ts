import { endpoint, jsonObject, reject, stringField } from '#lib/server/api.js';
import { ngoAccount } from '#lib/server/api-ngo.js';
import { setImpactUnit } from '#lib/server/ngo-studio.js';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = endpoint(async ({ request, locals }) => {
	const { ngoId } = ngoAccount(locals);
	const data = await jsonObject(request);
	const { costCents } = data;
	if (
		costCents !== null &&
		(typeof costCents !== 'number' || !Number.isSafeInteger(costCents) || costCents <= 0)
	)
		reject(400, 'Invalid costCents.');
	const result = await setImpactUnit(ngoId, {
		costCents,
		one: stringField(data, 'one', 80, true),
		many: stringField(data, 'many', 80, true),
		source: stringField(data, 'source', 500, true)
	});
	if ('error' in result) reject(400, result.error);
	return result;
});

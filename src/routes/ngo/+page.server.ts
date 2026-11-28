import { fail } from '@sveltejs/kit';
import { requireNgo, text } from '#lib/server/ngo.js';
import { setImpactUnit, studioDashboard } from '#lib/server/ngo-studio.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => studioDashboard((await parent()).ngo.id);

export const actions = {
	impact: async ({ request, locals }) => {
		const { ngoId } = requireNgo(locals);
		const data = await request.formData();
		const euros = text(data, 'euros');
		const result = await setImpactUnit(ngoId, {
			costCents: euros ? Math.round(Number(euros.replace(',', '.')) * 100) : null,
			one: text(data, 'one'),
			many: text(data, 'many'),
			source: text(data, 'source')
		});
		return 'error' in result ? fail(400, { impactError: result.error }) : result;
	}
} satisfies Actions;

import { error, fail, redirect } from '@sveltejs/kit';
import {
	advanceTime,
	editGiving,
	getSettings,
	webCheckout,
	webGiving
} from '#lib/server/donor-giving.js';
import { CHECKOUT_ORIGIN } from '#lib/server/payments.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => ({
	...(await getSettings(locals.user!)),
	payment: url.searchParams.get('payment')
});

export const actions = {
	giving: async ({ request, locals, url }) => {
		if (!locals.user) error(401);
		const result = await editGiving(
			locals.user,
			webGiving(await request.formData()),
			webCheckout(url.origin, 'settings')
		);
		if ('error' in result) return fail(result.status, { giving: true, error: result.error });
		if ('checkoutUrl' in result && result.checkoutUrl)
			redirect(303, result.checkoutUrl, { external: [CHECKOUT_ORIGIN] });
		return { giving: true, ...result };
	},
	time: async ({ request, locals }) => {
		if (!locals.user) error(401);
		const days = Number((await request.formData()).get('days'));
		const result = await advanceTime(locals.user, days);
		return 'error' in result ? fail(result.status, { error: result.error }) : result;
	}
} satisfies Actions;

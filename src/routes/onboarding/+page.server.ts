import { error, fail, redirect } from '@sveltejs/kit';
import { getOnboarding, startGiving, webCheckout, webGiving } from '#lib/server/donor-giving.js';
import { CHECKOUT_ORIGIN } from '#lib/server/payments.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user?.subscriptionStart) redirect(303, '/room');
	return { ...(await getOnboarding(locals.user)), paymentError: url.searchParams.has('payment') };
};

export const actions = {
	default: async ({ request, locals, url }) => {
		const user = locals.user;
		if (!user) error(401);
		if (user.subscriptionStart) redirect(303, '/room');
		const giving = webGiving(await request.formData());
		const result = await startGiving(user, giving, webCheckout(url.origin, 'onboarding'));
		if ('error' in result) return fail(result.status, { error: result.error });
		if (result.checkoutUrl) redirect(303, result.checkoutUrl, { external: [CHECKOUT_ORIGIN] });
		redirect(303, '/room?welcome');
	}
} satisfies Actions;

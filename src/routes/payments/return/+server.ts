import { error, redirect } from '@sveltejs/kit';
import { confirmCheckout } from '#lib/server/payments.js';
import type { RequestHandler } from './$types';

/** Stripe Checkout success URL: verifies the session and activates the monthly gift. */
export const GET: RequestHandler = async ({ url, locals }) => {
	const user = locals.user;
	if (!user || user.role !== 'donor') error(401);
	const from = url.searchParams.get('from') === 'settings' ? 'settings' : 'onboarding';
	const sessionId = url.searchParams.get('session_id');
	const ok = sessionId ? await confirmCheckout(user, sessionId) : false;
	if (!ok) redirect(303, `/${from}?payment=failed`);
	redirect(303, from === 'settings' ? '/settings?payment=done' : '/room?welcome');
};

import { handleWebhook } from '#lib/server/payments.js';
import type { RequestHandler } from './$types';

/** Stripe webhook endpoint (see README "Payments"). */
export const POST: RequestHandler = async ({ request }) =>
	new Response(null, { status: await handleWebhook(request) });

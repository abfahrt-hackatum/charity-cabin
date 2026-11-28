import { error, redirect } from '@sveltejs/kit';
import { createSession, invalidateSession } from '#lib/server/auth.js';
import { PERSONAS, pitchEnabled, resetFreshPersona } from '#lib/server/pitch.js';
import type { RequestHandler } from './$types';

/**
 * Logs the browser in as a demo persona and opens a page of the app. Used as the src of the
 * deck's phone iframe: `/pitch/as?who=fresh` (reset, starts onboarding) or
 * `/pitch/as?who=demo&to=/impact`.
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	if (!pitchEnabled()) error(404);
	const who = url.searchParams.get('who');
	if (who !== 'demo' && who !== 'fresh') error(400, 'Unknown persona');
	const to = url.searchParams.get('to') ?? '/room';
	// same-origin paths only ("//x" and "/\x" would leave the site)
	const target = /^\/(?![/\\])/.test(to) ? to : '/room';

	if (who === 'fresh') await resetFreshPersona();
	await invalidateSession(cookies);
	await createSession(cookies, PERSONAS[who], url.protocol === 'https:');
	redirect(303, who === 'fresh' ? '/onboarding' : target);
};

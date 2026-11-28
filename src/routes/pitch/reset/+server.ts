import { error, json } from '@sveltejs/kit';
import { pitchEnabled, resetDemoPersona, resetFreshPersona } from '#lib/server/pitch.js';
import type { RequestHandler } from './$types';

/** Presenter view "Reset demo": puts both personas into their pitch-ready state. */
export const POST: RequestHandler = async () => {
	if (!pitchEnabled()) error(404);
	await Promise.all([resetDemoPersona(), resetFreshPersona()]);
	return json({ ok: true });
};

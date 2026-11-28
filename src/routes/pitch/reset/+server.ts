import { error, json } from '@sveltejs/kit';
import { PERSONAS, pitchEnabled, resetPersona, type Persona } from '#lib/server/pitch.js';
import type { RequestHandler } from './$types';

/** Presenter view "Reset demo accounts": puts all personas into their pitch-ready state. */
export const POST: RequestHandler = async () => {
	if (!pitchEnabled()) error(404);
	await Promise.all((Object.keys(PERSONAS) as Persona[]).map(resetPersona));
	return json({ ok: true });
};

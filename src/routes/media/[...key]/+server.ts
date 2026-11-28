import { error } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const object = await env.MEDIA.get(params.key);
	if (!object) error(404, 'Not found');
	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set('etag', object.httpEtag);
	// keys are random and never overwritten
	headers.set('cache-control', 'public, max-age=31536000, immutable');
	// uploaded SVGs must never run scripts in our origin
	headers.set('content-security-policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
	headers.set('x-content-type-options', 'nosniff');
	return new Response(object.body, { headers });
};

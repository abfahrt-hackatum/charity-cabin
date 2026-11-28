import type { RequestHandler } from './$types';

/** Stripe browser handoff. The authenticated app or verified webhook still confirms payment. */
export const GET: RequestHandler = ({ url }) => {
	const result = url.searchParams.get('result');
	const message =
		result === 'completed'
			? 'Return to Charity Cabin to refresh your payment status.'
			: 'Return to Charity Cabin to continue.';
	return new Response(
		`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Charity Cabin</title></head><body><main><h1>Charity Cabin</h1><p>${message}</p></main></body></html>`,
		{
			headers: {
				'Content-Type': 'text/html; charset=utf-8',
				'Cache-Control': 'no-store',
				'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
				'Referrer-Policy': 'no-referrer'
			}
		}
	);
};

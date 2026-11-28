import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { syncDonations } from '#lib/server/account.js';
import { API_PATH, apiError } from '#lib/server/api.js';
import { nativeToken, nativeTransport } from '#lib/server/native-auth.js';
import { SESSION_COOKIE, validateSession } from '#lib/server/auth.js';

const PUBLIC = [
	'/login',
	'/register',
	'/media/',
	'/cabin/',
	'/payments/webhook',
	'/payments/native-return',
	'/pitch',
	'/try'
];

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	if (path === API_PATH || path.startsWith(API_PATH + '/')) {
		const transportError = nativeTransport(event.url);
		if (transportError) return transportError;
		try {
			const token = nativeToken(event.request);
			const result = token ? await validateSession(token) : null;
			event.locals.user = result?.user ?? null;
			event.locals.session = result?.session ?? null;
			const response = await resolve(event);
			if (response.status === 404 || response.status === 405) {
				if (!response.headers.get('content-type')?.startsWith('application/json')) {
					const fallback = apiError(
						response.status,
						response.status === 404
							? 'API route not found.'
							: 'Method is unavailable for this route.'
					);
					const allow = response.headers.get('allow');
					if (allow) fallback.headers.set('allow', allow);
					return fallback;
				}
			}
			return response;
		} catch {
			console.error('Charity Cabin native session handling failed', event.route.id);
			return apiError(500, 'The service could not complete the request.');
		}
	}

	const cookie = event.cookies.get(SESSION_COOKIE);
	const token = cookie?.startsWith('nat_') ? undefined : cookie;
	const result = token ? await validateSession(token) : null;
	if (token && !result) event.cookies.delete(SESSION_COOKIE, { path: '/' });
	event.locals.user = result?.user ?? null;
	event.locals.session = result?.session ?? null;

	const user = event.locals.user;
	// mock payments: materialise donation months that started (by the user's virtual clock)
	if (user?.role === 'donor' && user.subscriptionStart && !path.startsWith('/cabin/'))
		await syncDonations(user);
	if (!PUBLIC.some((p) => path === p || path.startsWith(p))) {
		// first-time visitors start by building a cabin; deep links ask to log in
		if (!user)
			redirect(303, path === '/' ? '/register' : `/login?next=${encodeURIComponent(path)}`);
		if (user.role === 'ngo' && !path.startsWith('/ngo') && path !== '/logout')
			redirect(303, '/ngo');
		if (user.role === 'donor') {
			if (path.startsWith('/ngo')) redirect(303, '/room');
			if (
				!user.subscriptionStart &&
				!path.startsWith('/onboarding') &&
				path !== '/payments/return' &&
				path !== '/logout'
			)
				redirect(303, '/onboarding');
		}
	}
	return resolve(event, { preload });
};

/**
 * Besides scripts and styles, preload the Latin font files (6 small woff2): text renders in the
 * right font straight away instead of jumping when the fonts arrive. Other scripts (latin-ext,
 * cyrillic, …) still load only when a page needs them.
 */
const preload = ({ type, path }: { type: 'js' | 'css' | 'font' | 'asset'; path: string }) =>
	type === 'js' ||
	type === 'css' ||
	(type === 'font' &&
		path.endsWith('.woff2') &&
		path.includes('-latin-') &&
		!path.includes('-ext-'));

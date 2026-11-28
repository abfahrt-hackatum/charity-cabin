import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { syncDonations } from '#lib/server/account.js';
import { SESSION_COOKIE, validateSession } from '#lib/server/auth.js';

const PUBLIC = ['/login', '/register', '/media/', '/cabin/', '/payments/webhook', '/pitch', '/try'];

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	const result = token ? await validateSession(token) : null;
	if (token && !result) event.cookies.delete(SESSION_COOKIE, { path: '/' });
	event.locals.user = result?.user ?? null;
	event.locals.session = result?.session ?? null;

	const path = event.url.pathname;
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

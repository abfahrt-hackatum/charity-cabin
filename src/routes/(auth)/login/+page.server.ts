import { fail, redirect } from '@sveltejs/kit';
import { createSession } from '#lib/server/auth.js';
import { authenticate } from '#lib/server/credentials.js';
import { text } from '#lib/server/ngo.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

const safeNext = (next: string | null) =>
	next && next.startsWith('/') && !next.startsWith('//') ? next : '/';

export const actions = {
	default: async ({ request, cookies, url }) => {
		const data = await request.formData();
		const email = text(data, 'email').toLowerCase();
		const password = text(data, 'password');
		if (!email || !password)
			return fail(400, { email, error: 'Please enter your email and password.' });

		const user = await authenticate(email, password);
		if (!user) return fail(400, { email, error: 'That email and password don’t match.' });

		await createSession(cookies, user.id, url.protocol === 'https:');
		redirect(303, safeNext(url.searchParams.get('next')));
	}
} satisfies Actions;

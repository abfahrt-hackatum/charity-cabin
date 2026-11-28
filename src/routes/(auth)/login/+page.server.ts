import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { createSession } from '#lib/server/auth.js';
import { db, schema } from '#lib/server/db/index.js';
import { verifyPassword } from '#lib/server/password.js';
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

		const [user] = await db.select().from(schema.user).where(eq(schema.user.email, email));
		if (!user || !(await verifyPassword(password, user.passwordHash)))
			return fail(400, { email, error: 'That email and password don’t match.' });

		await createSession(cookies, user.id, url.protocol === 'https:');
		redirect(303, safeNext(url.searchParams.get('next')));
	}
} satisfies Actions;

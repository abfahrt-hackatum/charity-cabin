import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { createSession } from '#lib/server/auth.js';
import { db, schema } from '#lib/server/db/index.js';
import { hashPassword } from '#lib/server/password.js';
import { text } from '#lib/server/ngo.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/');
};

export const actions = {
	default: async ({ request, cookies, url }) => {
		const data = await request.formData();
		const name = text(data, 'name');
		const email = text(data, 'email').toLowerCase();
		const password = text(data, 'password');

		if (!name || name.length > 40)
			return fail(400, { name, email, error: 'Please tell us your name.' });
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
			return fail(400, { name, email, error: 'Please enter a valid email.' });
		if (password.length < 8)
			return fail(400, { name, email, error: 'Your password needs at least 8 characters.' });

		const [existing] = await db
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.email, email));
		if (existing)
			return fail(400, { name, email, error: 'There is already a cabin for this email.' });

		const [user] = await db
			.insert(schema.user)
			.values({ name, email, passwordHash: await hashPassword(password) })
			.returning({ id: schema.user.id });
		await createSession(cookies, user.id, url.protocol === 'https:');
		redirect(303, '/onboarding');
	}
} satisfies Actions;

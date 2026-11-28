import { fail, redirect } from '@sveltejs/kit';
import { createSession } from '#lib/server/auth.js';
import { registerDonor } from '#lib/server/credentials.js';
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

		const result = await registerDonor(name, email, password);
		if (!result.user) return fail(400, { name, email, error: result.message });
		await createSession(cookies, result.user.id, url.protocol === 'https:');
		redirect(303, '/onboarding');
	}
} satisfies Actions;

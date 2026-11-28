import { redirect } from '@sveltejs/kit';
import { invalidateSession } from '#lib/server/auth.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => redirect(303, '/');

export const actions = {
	default: async ({ cookies, locals }) => {
		await invalidateSession(cookies);
		locals.user = null;
		locals.session = null;
		redirect(303, '/login');
	}
} satisfies Actions;

import { fail, redirect } from '@sveltejs/kit';
import { db, schema } from '#lib/server/db/index.js';
import { storeUpload } from '#lib/server/media.js';
import { requireNgo, text } from '#lib/server/ngo.js';
import type { Actions } from './$types';

export const actions = {
	save: async ({ request, locals }) => {
		const { ngoId, userId } = requireNgo(locals);
		const data = await request.formData();
		const title = text(data, 'title');
		const body = text(data, 'body');
		if (!title || !body) return fail(400, { error: 'Please add a title and some text.' });
		const image = await storeUpload(data.get('image'), `news/${ngoId}`, [
			'image/png',
			'image/jpeg',
			'image/webp'
		]);
		if (image && 'error' in image) return fail(400, { error: image.error });
		await db.insert(schema.newsPost).values({
			ngoId,
			authorId: userId,
			title: title.slice(0, 120),
			body: body.slice(0, 4000),
			imageUrl: image?.url ?? null
		});
		redirect(303, '/ngo/posts');
	}
} satisfies Actions;

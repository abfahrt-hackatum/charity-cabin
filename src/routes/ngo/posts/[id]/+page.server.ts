import { error, fail, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '#lib/server/db/index.js';
import { deleteUpload, storeUpload } from '#lib/server/media.js';
import { requireNgo, text } from '#lib/server/ngo.js';
import type { Actions, PageServerLoad } from './$types';

async function getPost(id: string, ngoId: string) {
	const [post] = await db
		.select()
		.from(schema.newsPost)
		.where(and(eq(schema.newsPost.id, id), eq(schema.newsPost.ngoId, ngoId)));
	if (!post) error(404, 'Post not found');
	return post;
}

export const load: PageServerLoad = async ({ params, locals }) => {
	return { post: await getPost(params.id, requireNgo(locals).ngoId) };
};

export const actions = {
	save: async ({ request, locals, params }) => {
		const { ngoId } = requireNgo(locals);
		const post = await getPost(params.id, ngoId);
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
		let imageUrl = post.imageUrl;
		if (image || data.get('removeImage')) {
			await deleteUpload(post.imageUrl);
			imageUrl = image?.url ?? null;
		}
		await db
			.update(schema.newsPost)
			.set({
				title: title.slice(0, 120),
				body: body.slice(0, 4000),
				imageUrl,
				updatedAt: new Date()
			})
			.where(eq(schema.newsPost.id, post.id));
		redirect(303, '/ngo/posts');
	},
	delete: async ({ locals, params }) => {
		const post = await getPost(params.id, requireNgo(locals).ngoId);
		await db.delete(schema.newsPost).where(eq(schema.newsPost.id, post.id));
		await deleteUpload(post.imageUrl);
		redirect(303, '/ngo/posts');
	}
} satisfies Actions;

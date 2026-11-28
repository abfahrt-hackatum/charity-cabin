import { error } from '@sveltejs/kit';
import { authUser } from './api';
import type { NewsPost } from './db/schema';
import { requireNgo } from './ngo';

export function ngoAccount(locals: App.Locals) {
	authUser(locals);
	return requireNgo(locals);
}

export function postDto({ id, ngoId, title, body, imageUrl, createdAt, updatedAt }: NewsPost) {
	return { id, ngoId, title, body, imageUrl, createdAt, updatedAt };
}

export function postPage(url: URL) {
	const limit = Number(url.searchParams.get('limit') ?? 30);
	const offset = Number(url.searchParams.get('offset') ?? 0);
	if (
		!Number.isSafeInteger(limit) ||
		limit < 1 ||
		limit > 100 ||
		!Number.isSafeInteger(offset) ||
		offset < 0
	)
		error(400, 'Choose a limit between 1 and 100 and a non-negative offset.');
	return { limit, offset };
}

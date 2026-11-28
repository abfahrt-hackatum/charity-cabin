import { error } from '@sveltejs/kit';

/** Returns the NGO id of the signed-in NGO account or throws 403. */
export function requireNgo(locals: App.Locals): { userId: string; ngoId: string } {
	const user = locals.user;
	if (!user || user.role !== 'ngo' || !user.ngoId) error(403, 'NGO accounts only');
	return { userId: user.id, ngoId: user.ngoId };
}

/** A trimmed text field ('' when missing or a file). */
export function text(data: FormData, key: string): string {
	const v = data.get(key);
	return typeof v === 'string' ? v.trim() : '';
}

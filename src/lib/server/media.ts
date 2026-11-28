import { env } from 'cloudflare:workers';

const TYPES: Record<string, string> = {
	'image/png': 'png',
	'image/svg+xml': 'svg',
	'image/webp': 'webp',
	'image/jpeg': 'jpg'
};
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export type UploadResult = { url: string } | { error: string } | null;

/**
 * Stores an uploaded image in R2 and returns its public URL (served by /media/[...key]).
 * Returns null when no file was provided.
 */
export async function storeUpload(
	file: FormDataEntryValue | null,
	prefix: string,
	allowed: string[] = Object.keys(TYPES)
): Promise<UploadResult> {
	if (!(file instanceof File) || file.size === 0) return null;
	if (!allowed.includes(file.type))
		return { error: `Unsupported file type (${file.type || 'unknown'}).` };
	if (file.size > MAX_UPLOAD_BYTES) return { error: 'File is larger than 4 MB.' };
	const key = `${prefix}/${crypto.randomUUID()}.${TYPES[file.type]}`;
	await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
	return { url: `/media/${key}` };
}

export async function deleteUpload(url: string | null | undefined) {
	if (url?.startsWith('/media/')) await env.MEDIA.delete(url.slice('/media/'.length));
}

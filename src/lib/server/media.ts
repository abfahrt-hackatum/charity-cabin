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
	const bytes = await file.arrayBuffer();
	if (!matchesImageType(bytes, file.type))
		return { error: 'File content does not match its image type.' };
	const key = `${prefix}/${crypto.randomUUID()}.${TYPES[file.type]}`;
	await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: file.type } });
	return { url: `/media/${key}` };
}

export async function deleteUpload(url: string | null | undefined) {
	if (url?.startsWith('/media/')) await env.MEDIA.delete(url.slice('/media/'.length));
}

/** R2 cleanup must not turn a committed D1 mutation into an apparent failed request. */
export async function discardUpload(url: string | null | undefined) {
	try {
		await deleteUpload(url);
	} catch {
		try {
			await deleteUpload(url);
		} catch {
			console.error('Charity Cabin could not remove an unused media object');
		}
	}
}

function matchesImageType(bytes: ArrayBuffer, type: string) {
	const prefix = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 12));
	const ascii = new TextDecoder().decode(prefix);
	switch (type) {
		case 'image/png':
			return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => prefix[i] === byte);
		case 'image/jpeg':
			return prefix[0] === 255 && prefix[1] === 216 && prefix[2] === 255;
		case 'image/webp':
			return ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP';
		case 'image/svg+xml':
			return /<svg(?:\s|>)/i.test(new TextDecoder().decode(bytes.slice(0, 4096)));
		default:
			return false;
	}
}

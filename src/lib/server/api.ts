import { error, isHttpError, json } from '@sveltejs/kit';
import type { RequestEvent, RequestHandler } from '@sveltejs/kit';
import type { User } from './db/schema';

export const API_PATH = '/api/v1';
const JSON_BYTES = 64 * 1024;
const MULTIPART_BYTES = 17 * 1024 * 1024;
const errors: Record<number, string> = {
	400: 'invalid_input',
	401: 'unauthenticated',
	403: 'forbidden',
	404: 'not_found',
	405: 'method_not_allowed',
	409: 'conflict',
	413: 'payload_too_large',
	415: 'unsupported_media_type',
	429: 'too_many_requests',
	500: 'internal_error',
	502: 'upstream_error',
	503: 'service_unavailable'
};

export function apiError(status: number, message: string, code = errors[status]) {
	const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
	if (status === 401) headers['WWW-Authenticate'] = 'Bearer';
	if (status === 429) headers['Retry-After'] = '900';
	return json({ error: { code: code ?? 'request_error', message } }, { status, headers });
}

/** JSON is always private; serialize Date objects to ISO strings through JSON.stringify. */
export function endpoint<P extends Partial<Record<string, string>>>(
	handler: (event: RequestEvent<P>) => unknown,
	status = 200
): RequestHandler<P> {
	return async (event) => {
		try {
			const value = await handler(event);
			const headers = { 'Cache-Control': 'no-store' };
			return status === 204
				? new Response(null, { status, headers })
				: json(value, { status, headers });
		} catch (cause) {
			if (cause instanceof ApiError) return apiError(cause.status, cause.message, cause.code);
			if (isHttpError(cause)) return apiError(cause.status, cause.body.message);
			console.error('Charity Cabin API handler failed', event.route.id, event.request.method);
			return apiError(500, 'The service could not complete the request.');
		}
	};
}

class ApiError extends Error {
	constructor(
		public readonly status: number,
		message: string,
		public readonly code: string
	) {
		super(message);
	}
}

export function reject(status: number, message: string, code = errors[status]): never {
	throw new ApiError(status, message, code);
}

export function authUser(locals: App.Locals): User {
	if (!locals.user) error(401, 'Sign in to continue.');
	return locals.user;
}

export function donor(locals: App.Locals, onboarded = true): User {
	const user = authUser(locals);
	if (user.role !== 'donor') error(403, 'Donor accounts only.');
	if (onboarded && !user.subscriptionStart)
		reject(409, 'Set up your monthly gift first.', 'onboarding_required');
	return user;
}

function checkBody(request: Request, kind: string, max: number) {
	const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
	if (contentType !== kind) error(415, `Expected ${kind}.`);
	if (Number(request.headers.get('content-length')) > max) error(413, 'Request is too large.');
}

async function boundedBody(request: Request, max: number) {
	const stream = request.body?.getReader();
	if (!stream) return new Uint8Array();
	const chunks: Uint8Array[] = [];
	let size = 0;
	try {
		for (;;) {
			const { done, value } = await stream.read();
			if (done) break;
			size += value.byteLength;
			if (size > max) {
				await stream.cancel();
				error(413, 'Request is too large.');
			}
			chunks.push(value);
		}
	} finally {
		stream.releaseLock();
	}
	const bytes = new Uint8Array(size);
	let offset = 0;
	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return bytes;
}

export async function jsonObject(request: Request) {
	checkBody(request, 'application/json', JSON_BYTES);
	const bytes = await boundedBody(request, JSON_BYTES);
	try {
		const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
		if (isObject(data)) return data;
	} catch {
		// Return the same error for invalid JSON and non-object JSON.
	}
	error(400, 'Expected a JSON object.');
}

export async function multipart(request: Request) {
	checkBody(request, 'multipart/form-data', MULTIPART_BYTES);
	const body = await boundedBody(request, MULTIPART_BYTES);
	try {
		return await new Response(body, { headers: request.headers }).formData();
	} catch {
		error(400, 'Invalid multipart form.');
	}
}

export function isObject(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function stringField(
	data: Record<string, unknown>,
	key: string,
	max: number,
	optional = false
) {
	const value = data[key];
	if (optional && value === undefined) return '';
	if (typeof value !== 'string' || value.length > max) error(400, `Invalid ${key}.`);
	return value.trim();
}

export const publicUser = (user: User) => ({
	id: user.id,
	name: user.name,
	email: user.email,
	role: user.role,
	ngoId: user.ngoId,
	onboarded: !!user.subscriptionStart
});

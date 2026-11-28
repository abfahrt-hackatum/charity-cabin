/**
 * Keeps every file the app needs on the device, so slow or missing wifi never shows up as
 * missing art, fonts or code (above all during the pitch). On install it downloads the whole
 * build (JS, CSS, fonts) and everything in static/ (room art, NGO logos); uploaded media
 * (/media/…) is kept the first time it loads. Those are served from the cache first.
 *
 * Pages and form actions always go to the server (they show live account state). The only
 * exception is the pitch deck and speaker view: if the network is gone, a reload still shows
 * their last copy.
 *
 * The speaker view asks for the state with `{ type: 'status' }` and can send
 * `{ type: 'warm', urls }` (media of the demo accounts) or `{ type: 'refill' }` (download again).
 */
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self as sw } from '$app/service-worker';
import type { SwStatus } from '../lib/pitch/swStatus';

const CACHE = `cache-${version}`;
/** Uploaded media: random, never overwritten keys, so it outlives app versions. */
const MEDIA = 'media-v1';
/** Last copy of the pitch pages, for a reload without network. */
const PAGES = 'pitch-pages-v1';

/** Absolute paths (the manifest's are relative to the app root, where this worker lives). */
const ASSETS = [...immutable, ...assets, ...prerendered].map(
	(f) => new URL(f.path, sw.location.href).pathname
);
const ASSET_SET = new Set(ASSETS);
const OFFLINE_PAGES = ['/pitch', '/pitch/presenter'];

/** Downloads every asset not cached yet. Missing ones are retried on the next call. */
async function fill() {
	const cache = await caches.open(CACHE);
	const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
	const todo = ASSETS.filter((path) => !have.has(path));
	// a few at a time, so a weak connection is not flooded
	for (let i = 0; i < todo.length; i += 8) {
		await Promise.allSettled(
			todo.slice(i, i + 8).map(async (path) => {
				const res = await fetch(path, { cache: 'reload' });
				if (res.ok) await cache.put(path, res);
			})
		);
	}
}

async function status(): Promise<SwStatus> {
	const cache = await caches.open(CACHE);
	const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
	const missing = ASSETS.filter((path) => !have.has(path));
	const media = (await (await caches.open(MEDIA)).keys()).length;
	return {
		type: 'sw-status',
		version,
		cached: ASSETS.length - missing.length,
		total: ASSETS.length,
		missing: missing.slice(0, 5),
		media
	};
}

sw.addEventListener('install', (event) => {
	// a failed file does not stop the install: the rest still works and fill() retries later
	event.waitUntil(fill().then(() => sw.skipWaiting()));
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key !== CACHE && key !== MEDIA && key !== PAGES) await caches.delete(key);
			}
			await sw.clients.claim();
		})()
	);
});

async function cacheFirst(cacheName: string, request: Request) {
	const cache = await caches.open(cacheName);
	const hit = await cache.match(request, { ignoreSearch: cacheName === CACHE });
	if (hit) return hit;
	const res = await fetch(request);
	if (res.ok && res.status === 200) void cache.put(request, res.clone());
	return res;
}

async function networkFirst(request: Request) {
	const cache = await caches.open(PAGES);
	try {
		const res = await fetch(request);
		if (res.ok) void cache.put(request, res.clone());
		return res;
	} catch (err) {
		const hit = await cache.match(request, { ignoreSearch: true });
		if (hit) return hit;
		throw err;
	}
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;

	if (ASSET_SET.has(url.pathname)) event.respondWith(cacheFirst(CACHE, request));
	else if (url.pathname.startsWith('/media/')) event.respondWith(cacheFirst(MEDIA, request));
	else if (request.mode === 'navigate' && OFFLINE_PAGES.includes(url.pathname))
		event.respondWith(networkFirst(request));
});

sw.addEventListener('message', (event) => {
	const data = event.data as { type: string; urls?: string[] };
	const reply = async () => event.source?.postMessage(await status());
	if (data?.type === 'status') event.waitUntil(reply());
	else if (data?.type === 'refill') event.waitUntil(fill().then(reply));
	else if (data?.type === 'warm' && data.urls) {
		const urls = data.urls.filter((u) => u.startsWith('/media/'));
		event.waitUntil(
			(async () => {
				const cache = await caches.open(MEDIA);
				await Promise.allSettled(
					urls.map(async (u) => {
						if (await cache.match(u)) return;
						const res = await fetch(u);
						if (res.ok) await cache.put(u, res);
					})
				);
				await reply();
			})()
		);
	}
});

<!--
	"Ready to present" card in the speaker view. Shows whether every app file (code, fonts, room
	art, logos, uploaded media) is stored on this laptop by the service worker, whether the server
	answers and how fast, and whether the deck runs locally (then nothing needs the internet) or
	on the deployed site (then the live phone needs the network for its pages).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { dev } from '$app/env';
	import Button from '#lib/components/Button.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import type { SwStatus } from './swStatus';

	/** A round trip above this makes the live phone feel sluggish. */
	const SLOW_MS = 600;
	const HEALTH_EVERY_MS = 5000;
	const HEALTH_TIMEOUT_MS = 4000;

	let sw = $state<SwStatus | null>(null);
	let swError = $state<string | null>(null);
	let online = $state(true);
	/** Last server round trip in ms, or null while unknown, 'down' when it failed. */
	let rtt = $state<number | 'down' | null>(null);
	let local = $state(false);
	let mediaWarmed = false;

	/** Whether this window itself loads its files through the worker. */
	let controlled = $state(true);
	/** No worker answered within a few seconds. */
	let noWorker = $state(false);

	const filesDone = $derived(!!sw && sw.cached === sw.total);
	const serverOk = $derived(typeof rtt === 'number');
	const slow = $derived(typeof rtt === 'number' && rtt > SLOW_MS);

	const verdict = $derived.by(() => {
		if (swError) return { tone: 'bad', text: swError };
		if (!sw && noWorker)
			return {
				tone: 'bad',
				text: dev
					? 'The dev server does not store the app files. For the talk, use npm run pitch:local.'
					: 'The app files are not being stored. Reload this page once.'
			};
		if (!sw) return { tone: 'wait', text: 'Getting ready to download the app files.' };
		if (!filesDone)
			return { tone: 'wait', text: `Downloading app files: ${sw.cached} of ${sw.total}.` };
		if (rtt === null) return { tone: 'wait', text: 'Checking the server.' };
		if (rtt === 'down')
			return {
				tone: 'bad',
				text: local
					? 'The local server does not answer. Is npm run pitch:local still running?'
					: 'No connection to the server. The slides work, the live phone does not.'
			};
		if (local)
			return { tone: 'good', text: 'Ready. Everything runs on this laptop, no internet needed.' };
		if (slow)
			return {
				tone: 'warn',
				text: `Slow connection (${rtt} ms). Art is stored here, but pages on the phone load slowly.`
			};
		return {
			tone: 'good',
			text: 'Ready. All files are stored here. The live phone needs the network.'
		};
	});

	const toneColor = {
		good: 'text-sage',
		warn: 'text-clay',
		bad: 'text-clay',
		wait: 'text-mocha'
	} as const;

	/** The installed worker. Talked to directly, so this works even when it does not control the
	 * page (first visit, or after a hard reload, which bypasses it). */
	let worker: ServiceWorker | null = null;
	function ask(message: unknown) {
		worker?.postMessage(message);
	}

	async function checkServer() {
		const started = performance.now();
		try {
			const res = await fetch('/pitch/health', {
				cache: 'no-store',
				signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS)
			});
			if (!res.ok) throw new Error(String(res.status));
			const body: { media: string[] } = await res.json();
			rtt = Math.round(performance.now() - started);
			if (!mediaWarmed) {
				mediaWarmed = true;
				ask({ type: 'warm', urls: body.media });
			}
		} catch {
			rtt = 'down';
		}
	}

	onMount(() => {
		local = /^(localhost|127\.|\[::1\]|10\.|192\.168\.)/.test(location.hostname);
		online = navigator.onLine;
		const setOnline = () => (online = navigator.onLine);
		window.addEventListener('online', setOnline);
		window.addEventListener('offline', setOnline);

		const onMessage = (e: MessageEvent<SwStatus>) => {
			if (e.data?.type === 'sw-status') sw = e.data;
		};
		const container = navigator.serviceWorker;
		let statusTimer: ReturnType<typeof setInterval> | undefined;
		const cleanups: (() => void)[] = [];
		if (!container) {
			swError =
				'This browser cannot store the app files. Use Chrome or Firefox over https or localhost.';
		} else {
			container.addEventListener('message', onMessage);
			container.startMessages();
			controlled = !!container.controller;
			container.addEventListener('controllerchange', () => (controlled = true));
			const noWorkerTimer = setTimeout(() => (noWorker = !sw), 6000);
			void container
				.getRegistration()
				.then((reg) => reg ?? container.ready)
				.then((reg) => {
					// installing → waiting → active: whichever exists, it answers our messages
					worker = reg.active ?? reg.waiting ?? reg.installing;
					ask({ type: 'refill' });
					statusTimer = setInterval(() => {
						worker = reg.active ?? worker;
						ask({ type: 'status' });
					}, 1500);
				});
			cleanups.push(() => clearTimeout(noWorkerTimer));
		}

		void checkServer();
		const healthTimer = setInterval(() => void checkServer(), HEALTH_EVERY_MS);
		return () => {
			clearInterval(statusTimer);
			cleanups.forEach((fn) => fn());
			clearInterval(healthTimer);
			container?.removeEventListener('message', onMessage);
			window.removeEventListener('online', setOnline);
			window.removeEventListener('offline', setOnline);
		};
	});
</script>

<div class="flex flex-col gap-2 card p-4 text-base">
	<p class="font-bold">Ready to present</p>
	<p class={['font-bold', toneColor[verdict.tone as keyof typeof toneColor]]} role="status">
		{verdict.text}
	</p>
	{#if sw && filesDone && !controlled}
		<p class="text-sm text-mocha">
			This window does not use the stored files yet. Reload it once, without a hard reload.
		</p>
	{/if}
	{#if sw && !filesDone}
		<ProgressBar value={sw.cached / sw.total} label="App files downloaded" />
	{/if}
	<dl class="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
		<dt class="text-mocha">Files</dt>
		<dd class={filesDone ? 'text-sage' : ''}>
			{sw ? `${sw.cached} of ${sw.total} stored` : 'waiting'}{sw?.media
				? `, ${sw.media} uploads`
				: ''}
		</dd>
		<dt class="text-mocha">Server</dt>
		<dd class={serverOk && !slow ? 'text-sage' : rtt === null ? '' : 'text-clay'}>
			{rtt === null ? 'checking' : rtt === 'down' ? 'not reachable' : `answers in ${rtt} ms`}
		</dd>
		<dt class="text-mocha">Runs on</dt>
		<dd class="truncate">{local ? 'this laptop' : 'the internet'}</dd>
		<dt class="text-mocha">Wifi</dt>
		<dd class={online ? '' : 'text-clay'}>{online ? 'connected' : 'offline'}</dd>
	</dl>
	{#if sw && !filesDone && sw.missing.length}
		<p class="truncate text-sm text-mocha" title={sw.missing.join('\n')}>
			Still missing {sw.missing[0]}
		</p>
	{/if}
	{#if sw && !filesDone}
		<Button variant="ghost" size="sm" onclick={() => ask({ type: 'refill' })}>Try again</Button>
	{/if}
</div>

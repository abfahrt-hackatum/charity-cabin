<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { goto, onNavigate, preloadCode } from '$app/navigation';
	import { prefersReducedMotion } from 'svelte/motion';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	/** The pages a donor moves between: their code is fetched while the browser is idle. */
	const MAIN_PAGES = ['/(app)/room', '/(app)/shop', '/(app)/impact', '/(app)/settings'] as const;

	// Page changes cross-fade (view transitions), instead of the new page snapping in. The data is
	// already loaded at this point, so this never delays a navigation.
	onNavigate((navigation) => {
		if (!document.startViewTransition || prefersReducedMotion.current) return;
		if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	onMount(() => {
		const warm = () => MAIN_PAGES.forEach((p) => void preloadCode(p).catch(() => {}));
		if ('requestIdleCallback' in window) requestIdleCallback(warm);
		else setTimeout(warm, 200);

		// Inside the pitch deck's phone (same-origin iframe), the deck can open another page as an
		// in-app navigation: no full reload, so the phone never flashes a loading screen.
		if (window.parent === window) return;
		const onMessage = (e: MessageEvent<{ type?: unknown; to?: unknown } | null>) => {
			if (e.source !== window.parent || e.origin !== location.origin) return;
			const to = e.data?.type === 'pitch-goto' ? e.data.to : null;
			// a same-origin app path from the deck (checked above), not a route constant
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			if (typeof to === 'string' && /^\/(?![/\\])/.test(to)) void goto(to);
		};
		window.addEventListener('message', onMessage);
		return () => window.removeEventListener('message', onMessage);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="theme-color" content="#FFF7EC" />
	<title>Charity Cabin</title>
</svelte:head>

<div class="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col">
	{@render children()}
</div>

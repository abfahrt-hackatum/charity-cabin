<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { prefersReducedMotion } from 'svelte/motion';
	import { glimmers } from '#lib/domain.js';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import GlimmerPill from '#lib/components/GlimmerPill.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import Room from '#lib/components/Room.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let busy = $state(false);
	let toast = $state<string | null>(null);
	let highlight = $state<string | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;

	// Collected glimmers fly from the Collect button into the balance pill.
	const FLIGHT_MS = 850;
	let pill = $state<HTMLElement>();
	let collectButton = $state<HTMLElement>();
	let from: DOMRect | undefined;
	let flying = $state<
		{ id: number; x: number; y: number; dx: number; dy: number; delay: number }[]
	>([]);

	function burst(n: number) {
		if (!from || !pill || prefersReducedMotion.current) return;
		const to = pill.getBoundingClientRect();
		const tx = to.left + 27;
		const ty = to.top + to.height / 2;
		const x = from.left + from.width / 2;
		const y = from.top + from.height / 2;
		flying = Array.from({ length: Math.min(n, 8) }, (_, i) => {
			const sx = x + (Math.random() - 0.5) * from!.width * 0.8;
			const sy = y + (Math.random() - 0.5) * 16;
			return { id: Date.now() + i, x: sx, y: sy, dx: tx - sx, dy: ty - sy, delay: i * 70 };
		});
		setTimeout(() => (flying = []), FLIGHT_MS + 8 * 70 + 100);
	}

	function showToast(message: string, ms = 3500) {
		toast = message;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = null), ms);
	}

	onMount(() => {
		const params = page.url.searchParams;
		const placed = params.get('placed');
		const item = placed ? data.layers.find((l) => l.id === placed) : undefined;
		if (item) {
			highlight = item.id;
			showToast(`${item.name} is now in your cabin`, 4000);
		} else if (params.has('welcome')) {
			showToast('Welcome! Mochi just moved in. Collect your first glimmers below.', 5000);
		}
		if (placed || params.has('welcome'))
			void goto(resolve('/(app)/room'), { state: page.state, shallow: true, replace: true });
		return () => clearTimeout(toastTimer);
	});

	const actions: { href: string; label: string; icon: IconName }[] = [
		{ href: resolve('/(app)/shop'), label: 'Shop', icon: 'bag' },
		{ href: resolve('/(app)/impact'), label: 'Impact', icon: 'heart' },
		{ href: resolve('/(app)/settings'), label: 'Settings', icon: 'settings' }
	];
</script>

<svelte:head><title>Your cabin · Charity Cabin</title></svelte:head>

<main class="relative h-dvh overflow-hidden">
	<Room layers={data.layers} zoomable {highlight} />

	<header
		class="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]"
	>
		<div class="flex items-center gap-2 rounded-full bg-cream/85 py-1.5 pr-4 pl-2 backdrop-blur">
			<img src="/cabin/logo.svg" alt="" class="h-7 w-7" />
			<h1 class="text-xl">Charity Cabin</h1>
		</div>
		<div class="pointer-events-auto">
			<GlimmerPill amount={data.wallet.balance} animated delay={FLIGHT_MS - 150} bind:ref={pill} />
		</div>
	</header>

	<nav
		class="absolute right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3"
		aria-label="Main"
	>
		{#each actions as a (a.href)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
			<a
				href={a.href}
				class="grid h-14 w-14 place-items-center rounded-full border-2 border-line bg-card text-cocoa shadow-[0_5px_0_0_var(--color-line),0_10px_24px_-10px_rgb(154_74_46/0.45)] transition active:translate-y-[5px] active:shadow-none"
				aria-label={a.label}
				title={a.label}
			>
				<Icon name={a.icon} size={24} />
			</a>
		{/each}
	</nav>

	<div
		class="pointer-events-none absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-start gap-3 pr-24 pl-4"
	>
		{#if toast}
			<p
				class="pointer-events-auto rounded-card bg-cocoa px-4 py-3 text-sm font-bold text-cream shadow-warm"
				role="status"
			>
				{toast}
			</p>
		{/if}
		{#if data.wallet.claimable > 0}
			<form
				method="POST"
				action="?/collect"
				class="pointer-events-auto"
				use:enhance={() => {
					busy = true;
					from = collectButton?.getBoundingClientRect();
					return async ({ update, result }) => {
						await update();
						busy = false;
						const n = result.type === 'success' ? Number(result.data?.collected ?? 0) : 0;
						if (n > 0) {
							burst(n);
							showToast(`+${glimmers(n)} collected`);
						}
					};
				}}
			>
				<button
					bind:this={collectButton}
					class="collect flex items-center gap-2 rounded-full bg-clay px-5 py-3.5 font-heading text-lg font-semibold text-white shadow-[0_5px_0_0_var(--color-clay-dark)] transition active:translate-y-[5px] active:shadow-none disabled:opacity-60"
					disabled={busy}
				>
					<Icon name="gift" size={20} /> Collect <Glimmer size={22} animated />
					{data.wallet.claimable}
				</button>
			</form>
		{:else if !toast}
			<p
				class="flex items-center gap-2 rounded-full bg-cream/90 px-4 py-2 text-sm font-bold text-mocha backdrop-blur"
			>
				<Icon name="clock" size={16} />
				{form?.collected ? 'All collected!' : 'New glimmers tomorrow'}
			</p>
		{/if}
	</div>

	{#each flying as f (f.id)}
		<span
			class="flyer pointer-events-none fixed z-50"
			style:left="{f.x}px"
			style:top="{f.y}px"
			style:--dx="{f.dx}px"
			style:--dy="{f.dy}px"
			style:animation-delay="{f.delay}ms"
			style:animation-duration="{FLIGHT_MS}ms"
		>
			<Glimmer size={22} />
		</span>
	{/each}
</main>

<style>
	/* Soft golden halo: there are glimmers waiting. */
	.collect {
		animation: halo 2.4s ease-in-out infinite;
	}
	@keyframes halo {
		0%,
		100% {
			box-shadow:
				0 5px 0 0 var(--color-clay-dark),
				0 0 0 0 rgb(242 181 68 / 0);
		}
		50% {
			box-shadow:
				0 5px 0 0 var(--color-clay-dark),
				0 0 0 8px rgb(242 181 68 / 0.35);
		}
	}
	.collect:active {
		animation: none;
	}
	.flyer {
		animation-name: fly;
		animation-timing-function: cubic-bezier(0.5, 0, 0.75, 0.4);
		animation-fill-mode: both;
	}
	@keyframes fly {
		0% {
			transform: translate(-50%, -50%) scale(0.4);
			opacity: 0;
		}
		15% {
			transform: translate(-50%, calc(-50% - 36px)) scale(1.2);
			opacity: 1;
		}
		90% {
			opacity: 1;
		}
		100% {
			transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.6) rotate(180deg);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.collect {
			animation: none;
		}
	}
</style>

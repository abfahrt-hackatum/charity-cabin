<!--
	The live phone: a real iframe of the app in a phone frame, positioned on the 1920 × 1080 stage.
	It glides between spots ('hero' right, 'left', 'hidden' below the stage). While a new page
	loads it shows a cream loading screen, or the `interlude` text (e.g. "4 months later") for at
	least INTERLUDE_MS so the time jump reads as a moment.
-->
<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { PhoneSpot } from './deck';

	let {
		src,
		spot,
		interlude = null,
		disabled = false,
		onframe
	}: {
		src: string | null;
		spot: PhoneSpot;
		interlude?: string | null;
		/** Live demo not available (payments not skippable): show a note instead. */
		disabled?: boolean;
		/** Called after every full page load inside the iframe. */
		onframe?: (frame: HTMLIFrameElement) => void;
	} = $props();

	/** CSS size of the app inside the phone (a common phone viewport). */
	const VIEW_W = 390;
	const VIEW_H = 844;
	/** App pixels → stage pixels. */
	const ZOOM = 1.07;
	const INTERLUDE_MS = 1800;

	let frame = $state<HTMLIFrameElement>();
	let loading = $state(true);
	let showInterlude = $state(false);
	let shownSrc: string | null = null;
	let minUntil = 0;
	let hideTimer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		if (src === shownSrc) return;
		shownSrc = src;
		loading = true;
		clearTimeout(hideTimer);
		showInterlude = !!interlude;
		minUntil = interlude ? Date.now() + (prefersReducedMotion.current ? 900 : INTERLUDE_MS) : 0;
	});

	function loaded() {
		if (!frame) return;
		onframe?.(frame);
		clearTimeout(hideTimer);
		hideTimer = setTimeout(
			() => {
				loading = false;
				showInterlude = false;
			},
			Math.max(0, minUntil - Date.now())
		);
	}
</script>

<div class="phone spot-{spot}" aria-hidden={spot === 'hidden'}>
	<div class="screen" style:width="{VIEW_W * ZOOM}px" style:height="{VIEW_H * ZOOM}px">
		{#if disabled}
			<div class="cover">
				<Icon name="lock" size={56} />
				<p class="font-heading text-3xl">Live demo is off here</p>
				<p class="text-xl text-mocha">Use a deployment with skippable payments.</p>
			</div>
		{:else if src}
			<iframe
				bind:this={frame}
				{src}
				title="Charity Cabin, live"
				allow="web-share; clipboard-write"
				style:width="{VIEW_W}px"
				style:height="{VIEW_H}px"
				style:transform="scale({ZOOM})"
				onload={loaded}
			></iframe>
		{/if}
		{#if !disabled && (loading || showInterlude)}
			<div class="cover" class:interlude={showInterlude}>
				{#if showInterlude}
					<span class="calendar"><Icon name="calendar" size={88} stroke={1.8} /></span>
					<p class="font-heading text-5xl font-semibold">{interlude}</p>
					<span class="sparkles"><Glimmer size={40} animated /></span>
				{:else}
					<Glimmer size={64} animated />
				{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	.phone {
		position: absolute;
		left: 0;
		top: 0;
		padding: 16px;
		border-radius: 64px;
		background: var(--color-cocoa);
		box-shadow:
			0 40px 80px -30px rgb(74 47 34 / 0.55),
			inset 0 0 0 3px rgb(255 255 255 / 0.08);
		transition:
			transform 1000ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 600ms ease;
		will-change: transform;
	}
	.spot-left {
		transform: translate(200px, 72px);
	}
	.spot-hero {
		transform: translate(1240px, 96px) rotate(3deg);
		/* decoration on the title / end slide: a stray click or scroll must not move the cabin */
		pointer-events: none;
	}
	.spot-hidden {
		transform: translate(200px, 1200px) rotate(-4deg);
		opacity: 0;
		pointer-events: none;
	}
	.screen {
		position: relative;
		overflow: hidden;
		border-radius: 48px;
		background: var(--color-cream);
	}
	iframe {
		display: block;
		border: 0;
		transform-origin: 0 0;
	}
	.cover {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 20px;
		padding: 40px;
		text-align: center;
		background: var(--color-cream);
		color: var(--color-cocoa);
	}
	.calendar {
		color: var(--color-clay);
		animation: flip 600ms cubic-bezier(0.34, 1.56, 0.64, 1) 3;
	}
	.interlude p {
		animation: pop 700ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}
	@keyframes flip {
		0% {
			transform: rotateX(0deg);
		}
		50% {
			transform: rotateX(80deg);
		}
		100% {
			transform: rotateX(0deg);
		}
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.85);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.phone {
			transition: opacity 300ms ease;
		}
		.calendar,
		.interlude p {
			animation: none;
		}
	}
</style>

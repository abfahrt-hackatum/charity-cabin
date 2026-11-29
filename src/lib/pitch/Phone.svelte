<!--
	The phone: a real iframe of the app (or a screen recording, `video`) in a phone frame,
	positioned on the 1920 × 1080 stage.
	It glides between spots ('hero' right, 'left', 'hidden' below the stage). While a new page
	loads it shows a cream loading screen, or the `interlude` text (e.g. "4 months later") for at
	least INTERLUDE_MS so the time jump reads as a moment: a calendar tears off one page per month
	(its leading number) until it shows this month. A video waits under the same cover and starts
	once it lifts; it plays once and stays on its last frame, and a small tick appears at the
	phone's bottom right. It lies over the iframe, so the live
	app keeps its state for the slides that still show it.
-->
<script lang="ts">
	import { backOut, cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { VIDEO_H, VIDEO_W, type PhoneSpot } from './deck';

	let {
		src,
		spot,
		interlude = null,
		disabled = false,
		video,
		restart = 0,
		loop = false,
		onframe
	}: {
		src: string | null;
		/** Screen recording shown instead of the live app. */
		video?: string;
		/** Changing it plays the video again from the start. */
		restart?: number;
		/** Play the video again and again instead of stopping on its last frame. */
		loop?: boolean;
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
	/** Each month page of the interlude calendar flips this long after the previous one. */
	const PAGE_MS = 320;
	const INTERLUDE_MS = 2300;
	/** A video starts once the phone has (nearly) glided into its spot. */
	const VIDEO_DELAY_MS = 500;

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
		// never hide the app for long, even when its load event does not come
		hideTimer = setTimeout(() => (loading = false), Math.max(0, minUntil - Date.now()) + 5000);
	});

	// ---- video ----
	let videoEl = $state<HTMLVideoElement>();
	let videoLoading = $state(false);
	let videoMissing = $state(false);
	/** The video has played to its end (a small tick next to the phone tells the presenter). */
	let videoEnded = $state(false);
	let videoUntil = 0;
	let videoTimer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		void restart;
		if (!video) return;
		videoLoading = true;
		videoMissing = false;
		videoEnded = false;
		showInterlude = !!interlude;
		videoUntil =
			Date.now() +
			(interlude ? (prefersReducedMotion.current ? 900 : INTERLUDE_MS) : VIDEO_DELAY_MS);
		return () => clearTimeout(videoTimer);
	});

	function videoReady() {
		clearTimeout(videoTimer);
		videoTimer = setTimeout(
			() => {
				videoLoading = false;
				void videoEl?.play().catch(() => {});
			},
			Math.max(0, videoUntil - Date.now())
		);
	}

	const screenW = $derived(video ? (VIEW_H * ZOOM * VIDEO_W) / VIDEO_H : VIEW_W * ZOOM);
	const covered = $derived(video ? videoLoading : !disabled && loading);

	/** Month names from "N months ago" up to this month, for the calendar pages. */
	const months = $derived.by(() => {
		const count = Math.min(12, parseInt(interlude ?? '', 10) || 0);
		const now = new Date();
		return Array.from({ length: count + 1 }, (_, i) =>
			new Date(now.getFullYear(), now.getMonth() - count + i, 1).toLocaleString('en', {
				month: 'short'
			})
		);
	});

	/**
	 * The cover leaves softly instead of snapping away: it fades out while growing a little, so
	 * the app seems to come forward out of the loading or "months later" screen.
	 */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	function reveal(_node?: Element) {
		return {
			duration: prefersReducedMotion.current ? 200 : 550,
			easing: cubicOut,
			css: (t: number) =>
				prefersReducedMotion.current
					? `opacity: ${t}`
					: `opacity: ${t}; transform: scale(${1 + (1 - t) * 0.06})`
		};
	}

	/** The ended tick pops in (only fades with prefers-reduced-motion). */
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	function pop(_node?: Element) {
		return {
			duration: prefersReducedMotion.current ? 150 : 400,
			easing: backOut,
			css: (t: number) =>
				prefersReducedMotion.current ? `opacity: ${t}` : `opacity: ${t}; transform: scale(${t})`
		};
	}

	function loaded() {
		if (!frame) return;
		onframe?.(frame);
		clearTimeout(hideTimer);
		hideTimer = setTimeout(
			// showInterlude stays as it is, so the cover keeps its content while it fades out
			() => (loading = false),
			Math.max(0, minUntil - Date.now())
		);
	}
</script>

<div class="phone spot-{spot}" aria-hidden={spot === 'hidden'}>
	<div class="screen" style:width="{screenW}px" style:height="{VIEW_H * ZOOM}px">
		{#if disabled && !video}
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
		{#if video}
			{#key `${video}:${restart}`}
				<video
					bind:this={videoEl}
					class="video"
					src={video}
					muted
					{loop}
					playsinline
					preload="auto"
					onloadeddata={videoReady}
					onended={() => (videoEnded = true)}
					onerror={() => (videoMissing = true)}
				></video>
			{/key}
			{#if videoMissing}
				<div class="cover">
					<Icon name="lock" size={56} />
					<p class="font-heading text-3xl">Video missing</p>
					<p class="text-xl text-mocha">Add static{video}</p>
				</div>
			{/if}
		{/if}
		{#if covered && !videoMissing}
			<div class="cover" class:interlude={showInterlude} out:reveal>
				{#if showInterlude}
					<div class="calendar" aria-hidden="true">
						<span class="rings"></span>
						<!-- the first month on top; each page flips away to show the next one -->
						{#each months as month, i (i)}
							<span
								class="page"
								class:flips={i < months.length - 1}
								style:z-index={months.length - i}
								style:--delay="{250 + i * PAGE_MS}ms"
							>
								{month}
							</span>
						{/each}
					</div>
					<p class="title font-heading text-5xl font-semibold">{interlude}</p>
				{:else}
					<Glimmer size={64} animated />
				{/if}
			</div>
		{/if}
	</div>
	{#if video && videoEnded}
		<span class="ended" role="img" aria-label="Video ended" in:pop>
			<Icon name="check" size={22} stroke={3} />
		</span>
	{/if}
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
		transition: width 600ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	/* outside the screen, beside the phone's bottom right corner: never covers the app */
	.ended {
		position: absolute;
		right: -52px;
		bottom: 16px;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: var(--color-sage);
		color: white;
	}
	.video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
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
		/* the phone stays usable at any moment: taps go through to the app underneath */
		pointer-events: none;
	}
	.calendar {
		position: relative;
		width: 220px;
		height: 210px;
		perspective: 700px;
	}
	/* the binding rings: a clay strip across the top of the card */
	.rings {
		position: absolute;
		inset: 0 0 auto;
		z-index: 20;
		height: 40px;
		border-radius: 28px 28px 0 0;
		background: var(--color-clay);
	}
	.page {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		padding-top: 40px;
		border-radius: 28px;
		background: var(--color-card);
		box-shadow: var(--shadow-warm);
		color: var(--color-cocoa);
		font-family: var(--font-heading);
		font-size: 76px;
		font-weight: 600;
		transform-origin: 50% 40px;
		backface-visibility: hidden;
	}
	.page.flips {
		animation: tear 420ms cubic-bezier(0.55, 0, 0.75, 0.4) var(--delay) forwards;
	}
	.title {
		animation: rise 600ms cubic-bezier(0.22, 1, 0.36, 1) 150ms both;
	}
	@keyframes tear {
		to {
			transform: rotateX(100deg);
			opacity: 0;
		}
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(16px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.phone {
			transition: opacity 300ms ease;
		}
		.screen {
			transition: none;
		}
		.title {
			animation: none;
		}
		/* no flipping: only this month's page */
		.page.flips {
			animation: none;
			opacity: 0;
		}
	}
</style>

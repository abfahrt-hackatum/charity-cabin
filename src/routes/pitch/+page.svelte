<!--
	Pitch deck. Everything is laid out on a fixed 1920 × 1080 stage that is scaled to fit any
	screen (letterboxed), so projectors, odd resolutions, browser zoom and screen sharing all show
	the same picture. The phone is a live iframe of the app. Keys: → / PageDown / Space next,
	← / PageUp back, F fullscreen, S speaker view, B or . blank screen, R reload phone.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Phone from '#lib/pitch/Phone.svelte';
	import {
		CHANNEL,
		SLIDES,
		targetKey,
		targetUrl,
		type DeckCommand,
		type DeckState,
		type PhoneContext
	} from '#lib/pitch/deck.js';
	import { enter, leave } from '#lib/pitch/motion.js';
	import End from '#lib/pitch/slides/End.svelte';
	import Intro from '#lib/pitch/slides/Intro.svelte';
	import LiveSteps from '#lib/pitch/slides/LiveSteps.svelte';
	import Problem from '#lib/pitch/slides/Problem.svelte';
	import Solution from '#lib/pitch/slides/Solution.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const W = 1920;
	const H = 1080;
	let vw = $state(W);
	let vh = $state(H);
	const scale = $derived(Math.min(vw / W, vh / H));

	let slide = $state(0);
	let step = $state(0);
	let startedAt = $state<number | null>(null);
	let blank = $state(false);
	let idle = $state(false);
	let fullscreen = $state(false);
	let hint = $state(true);
	const current = $derived(SLIDES[slide]);

	// ---- navigation ----
	/** Direction of the last move (1 = forward), so slides arrive from the side we head to. */
	let dir = $state<1 | -1>(1);

	function go(delta: 1 | -1) {
		hint = false;
		dir = delta;
		blank = false;
		if (delta > 0) {
			if (step < current.steps) step++;
			else if (slide < SLIDES.length - 1) {
				slide++;
				step = 0;
			}
		} else if (step > 0) step--;
		else if (slide > 0) {
			slide--;
			step = SLIDES[slide].steps;
		}
		// the talk starts when we leave the title; count the title's time too
		if (startedAt === null && slide > 0) startedAt = Date.now() - SLIDES[0].seconds * 1000;
	}

	function goto(index: number) {
		const next = Math.max(0, Math.min(SLIDES.length - 1, index));
		dir = next < slide ? -1 : 1;
		slide = next;
		step = 0;
	}

	function toggleFullscreen() {
		hint = false;
		if (document.fullscreenElement) void document.exitFullscreen();
		else void document.documentElement.requestFullscreen().catch(() => {});
	}

	function openSpeakerView() {
		hint = false;
		window.open('/pitch/presenter', 'charity-cabin-presenter', 'popup,width=1100,height=760');
	}

	const isTyping = (el: EventTarget | null) =>
		el instanceof Element &&
		(el.matches('textarea, select, [contenteditable=""], [contenteditable="true"]') ||
			(el.matches('input') &&
				!el.matches('[type=button], [type=submit], [type=checkbox], [type=radio]')));

	/**
	 * Shared key handling for the deck and the phone. Inside the phone only clicker keys
	 * (PageUp/PageDown) always work; other keys are left alone while the demo needs them.
	 */
	function onKey(e: KeyboardEvent, fromPhone = false) {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const clicker = e.key === 'PageDown' || e.key === 'PageUp';
		if (fromPhone && !clicker) {
			if (isTyping(e.target)) return;
			if (e.key === ' ' && e.target instanceof Element && e.target.closest('button, a')) return;
		}
		let handled = true;
		switch (e.key) {
			case 'ArrowRight':
			case 'ArrowDown':
			case 'PageDown':
			case ' ':
				go(1);
				break;
			case 'ArrowLeft':
			case 'ArrowUp':
			case 'PageUp':
			case 'Backspace':
				go(-1);
				break;
			case 'Home':
				goto(0);
				break;
			case 'End':
				goto(SLIDES.length - 1);
				break;
			case 'f':
			case 'F':
				toggleFullscreen();
				break;
			case 's':
			case 'S':
				openSpeakerView();
				break;
			case 'b':
			case 'B':
			case '.':
				blank = !blank;
				break;
			case 'Escape':
				if (blank) blank = false;
				else handled = false;
				break;
			case 'r':
			case 'R':
				syncPhone(true);
				break;
			default:
				handled = false;
		}
		if (handled) e.preventDefault();
	}

	// ---- live phone ----
	let phoneSrc = $state<string | null>(null);
	let interlude = $state<string | null>(null);
	let phone = $state<PhoneContext>({
		path: null,
		onboardingStep: null,
		section: null,
		sheet: null
	});
	let frameEl: HTMLIFrameElement | undefined;
	let loadedKey: string | null = null;
	let loadedWho: string | null = null;
	let nonce = 0;

	/**
	 * Point the phone at the current slide's target. Slides without a phone preload the next
	 * slide's target, so the demo is warm when we get there. Only reloads when the target changes,
	 * so stepping back and forth never throws away demo progress (R forces a reload).
	 */
	function syncPhone(force = false) {
		const own = SLIDES[slide].phone.target;
		const target = own ?? SLIDES.slice(slide + 1).find((s) => s.phone.target)?.phone.target;
		if (!target) return;
		const key = targetKey(target);
		if (key === loadedKey && !force) return;
		// the time jump only plays when the persona really changes (not when stepping back to it)
		interlude =
			own && loadedWho !== null && loadedWho !== target.who
				? (SLIDES[slide].phone.interlude ?? null)
				: null;
		// same signed-in demo account and the app is up: navigate inside it (instant, no reload)
		if (
			target.who === loadedWho &&
			target.who !== 'fresh' &&
			!force &&
			navigateInPhone(target.to, key)
		) {
			loadedKey = key;
			return;
		}
		// otherwise open the page, switching persona first when needed
		phoneSrc =
			target.who === loadedWho && target.who !== 'fresh' && !force
				? `${target.to}${target.to.includes('?') ? '&' : '?'}pitch=${++nonce}`
				: `${targetUrl(target)}&n=${++nonce}`;
		loadedKey = key;
		loadedWho = target.who;
		// until the new page has loaded, the old one must not drive the slide text
		frameEl = undefined;
		phone = { path: null, onboardingStep: null, section: null, sheet: null };
	}

	/** Asks the app in the phone to open `to` client-side (see routes/+layout.svelte). */
	function navigateInPhone(to: string, key: string) {
		try {
			const view = frameEl?.contentWindow;
			// only our own app listens (not e.g. Stripe Checkout)
			if (!view || view.location.origin !== location.origin) return false;
			const from = view.location.pathname;
			view.postMessage({ type: 'pitch-goto', to }, location.origin);
			// the app may not have been listening yet (still starting): then load the page instead
			setTimeout(() => {
				const path = new URL(to, location.origin).pathname;
				if (loadedKey === key && from !== path && readPhone().path === from) syncPhone(true);
			}, 2000);
			return true;
		} catch {
			return false;
		}
	}

	$effect(() => {
		void slide;
		untrack(() => syncPhone());
	});

	function onFrame(frame: HTMLIFrameElement) {
		frameEl = frame;
		try {
			frame.contentWindow?.addEventListener('keydown', (e) => onKey(e, true));
			// desktop scrollbars look wrong on a phone
			const style = frame.contentDocument?.createElement('style');
			if (style) {
				style.textContent = 'html, * { scrollbar-width: none; }';
				frame.contentDocument?.head.appendChild(style);
			}
		} catch {
			// cross-origin page (e.g. Stripe): no key forwarding
		}
	}

	/** Which page / onboarding step the demo is on, so the slide text can follow along. */
	function readPhone(): PhoneContext {
		try {
			const doc = frameEl?.contentDocument;
			const view = frameEl?.contentWindow;
			if (!doc || !view) return { path: null, onboardingStep: null, section: null, sheet: null };
			const steps = [...doc.querySelectorAll('ol[aria-label="Progress"] > li')];
			const currentStep = steps.findIndex((li) => li.getAttribute('aria-current') === 'step');
			// the last section heading that made it into the upper half of the screen
			const section = [...doc.querySelectorAll('main section h2')]
				.filter((h) => h.getBoundingClientRect().top < view.innerHeight * 0.5)
				.at(-1);
			// a floating bottom sheet (ItemSheet), e.g. an item's upgrade sheet in the room
			const sheet = doc.querySelector('section.sheet-in[aria-label]');
			return {
				path: doc.location.pathname,
				onboardingStep: currentStep >= 0 ? currentStep : null,
				section: section?.textContent?.trim() ?? null,
				sheet: sheet?.getAttribute('aria-label') ?? null
			};
		} catch {
			return { path: null, onboardingStep: null, section: null, sheet: null };
		}
	}

	// ---- presenter window ----
	let channel: BroadcastChannel | undefined;
	function broadcast() {
		const message: DeckState = {
			type: 'state',
			slide,
			step,
			startedAt,
			phonePath: phone.path
		};
		channel?.postMessage(message);
	}
	$effect(() => {
		void [slide, step, startedAt, phone.path];
		untrack(broadcast);
	});

	// ---- keep the slide in the URL, so a reload lands on the same slide ----
	let restored = $state(false);
	$effect(() => {
		if (!restored) return;
		const hash = `#${slide + 1}`;
		// plain history API: only the hash changes, SvelteKit's page state is kept as is
		if (location.hash !== hash) history.replaceState(history.state, '', hash);
	});

	onMount(() => {
		const fromHash = () => {
			const n = Number(location.hash.slice(1));
			if (Number.isInteger(n) && n >= 1 && n - 1 !== slide) goto(n - 1);
		};
		fromHash();
		restored = true;
		window.addEventListener('hashchange', fromHash);

		channel = new BroadcastChannel(CHANNEL);
		channel.onmessage = (e: MessageEvent<DeckCommand>) => {
			const cmd = e.data;
			if (cmd.type === 'go') go(cmd.delta);
			else if (cmd.type === 'goto') goto(cmd.slide);
			else if (cmd.type === 'reload-phone') syncPhone(true);
			else if (cmd.type === 'reset-timer') startedAt = Date.now();
			else if (cmd.type === 'hello') broadcast();
		};

		const poll = setInterval(() => {
			const next = readPhone();
			if (
				next.path !== phone.path ||
				next.onboardingStep !== phone.onboardingStep ||
				next.section !== phone.section ||
				next.sheet !== phone.sheet
			)
				phone = next;
		}, 300);

		// hide the cursor when it rests, show it when it moves
		let idleTimer: ReturnType<typeof setTimeout>;
		const wake = () => {
			idle = false;
			clearTimeout(idleTimer);
			idleTimer = setTimeout(() => (idle = true), 2500);
		};
		window.addEventListener('pointermove', wake);
		wake();

		const hintTimer = setTimeout(() => (hint = false), 6000);
		const onFullscreen = () => (fullscreen = !!document.fullscreenElement);
		document.addEventListener('fullscreenchange', onFullscreen);

		// keep the screen awake while presenting
		let lock: WakeLockSentinel | undefined;
		const keepAwake = () => {
			if (document.visibilityState !== 'visible' || !navigator.wakeLock) return;
			navigator.wakeLock.request('screen').then(
				(l) => (lock = l),
				() => {} // not supported or denied: fine
			);
		};
		keepAwake();
		document.addEventListener('visibilitychange', keepAwake);

		const html = document.documentElement;
		const overflow = html.style.overflow;
		html.style.overflow = 'hidden';

		return () => {
			channel?.close();
			window.removeEventListener('hashchange', fromHash);
			clearInterval(poll);
			clearTimeout(idleTimer);
			clearTimeout(hintTimer);
			window.removeEventListener('pointermove', wake);
			document.removeEventListener('fullscreenchange', onFullscreen);
			document.removeEventListener('visibilitychange', keepAwake);
			void lock?.release();
			html.style.overflow = overflow;
		};
	});
</script>

<svelte:head>
	<title>Charity Cabin · Pitch</title>
</svelte:head>

<svelte:window
	bind:innerWidth={vw}
	bind:innerHeight={vh}
	onkeydown={(e: KeyboardEvent) => onKey(e)}
/>

<div class="deck" class:idle>
	<div class="stage" style:transform="translate(-50%, -50%) scale({scale})">
		{#key slide}
			<div class="slide" in:enter={{ dir }} out:leave={{ dir }}>
				{#if current.id === 'intro'}
					<Intro />
				{:else if current.id === 'problem'}
					<Problem {step} />
				{:else if current.id === 'solution'}
					<Solution ngos={data.ngos} causeCount={data.causeCount} />
				{:else if current.id === 'onboarding'}
					<LiveSteps
						{phone}
						kicker="Live demo"
						headline="Start giving in a minute"
						items={[
							{ title: 'Pick the causes you care about', match: { path: '/onboarding', step: 0 } },
							{ title: 'Get matched with real NGOs', match: { path: '/onboarding', step: 1 } },
							{
								title: 'Split your donation between them',
								match: { path: '/onboarding', step: 2 }
							},
							{ title: 'Choose a monthly amount and pay', match: { path: '/onboarding', step: 3 } },
							{ title: 'Get your cabin and a welcome gift', match: { path: '/room' } }
						]}
					/>
				{:else if current.id === 'later'}
					<LiveSteps
						{phone}
						kicker="Live demo, 4 months later"
						headline="Your giving builds your cabin"
						items={[
							{ title: 'Collect the Glimmers you received', match: { path: '/room' } },
							{
								title: 'Spend them on a cozier bed',
								match: { path: '/room', sheet: ': upgrade' }
							},
							{
								title: 'Unlock NGO exclusives by supporting them long-term.',
								match: { path: '/shop' }
							}
						]}
						footer="The longer you give, the cozier your cabin gets."
					/>
				{:else if current.id === 'impact'}
					<LiveSteps
						{phone}
						kicker="Live demo"
						headline="Real impact, made visible"
						items={[
							{ title: 'How much you gave to each NGO', match: { path: '/impact' } },
							{
								title: 'What your money made happen',
								match: { path: '/impact', section: 'What your donation does' }
							},
							{ title: 'News straight from the NGOs', match: { path: '/impact', section: 'News' } }
						]}
						footer="Your own impact, in real results."
					/>
				{:else if current.id === 'end'}
					<End />
				{/if}
			</div>
		{/key}

		<Phone
			src={phoneSrc}
			spot={current.phone.spot}
			{interlude}
			disabled={!data.demo}
			onframe={onFrame}
		/>

		<nav class="dots" aria-label="Slides">
			{#each SLIDES as s, i (s.id)}
				<button
					type="button"
					class="dot"
					class:on={i === slide}
					aria-label={s.title}
					aria-current={i === slide ? 'step' : undefined}
					onclick={() => goto(i)}
				></button>
			{/each}
		</nav>

		<div class="arrows">
			<button type="button" aria-label="Previous" onclick={() => go(-1)}>
				<Icon name="back" size={40} stroke={2.5} />
			</button>
			<button type="button" aria-label="Next" onclick={() => go(1)}>
				<Icon name="next" size={40} stroke={2.5} />
			</button>
		</div>

		{#if hint && !fullscreen}
			<p class="hint" out:leave>
				<kbd>F</kbd> fullscreen <kbd>S</kbd> speaker view <kbd>→</kbd> next <kbd>B</kbd> blank
			</p>
		{/if}
	</div>

	<div class="blank" class:on={blank} aria-hidden={!blank}></div>
</div>

<style>
	/* escapes the app's centered mobile column */
	.deck {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background: var(--color-cream);
		user-select: none;
	}
	.deck.idle {
		cursor: none;
	}
	.stage {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 1920px;
		height: 1080px;
		overflow: hidden;
		transform-origin: center;
	}
	.slide {
		position: absolute;
		inset: 0;
	}
	.stage :global(.kicker) {
		display: inline-block;
		padding: 10px 28px;
		border-radius: 999px;
		background: var(--color-tile);
		color: var(--color-clay);
		font-family: var(--font-heading);
		font-weight: 600;
		font-size: 34px;
	}
	.dots {
		position: absolute;
		left: 50%;
		bottom: 36px;
		display: flex;
		gap: 14px;
		transform: translateX(-50%);
	}
	.dot {
		width: 16px;
		height: 16px;
		border-radius: 999px;
		background: var(--color-line);
		transition:
			width 400ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 400ms ease;
	}
	.dot.on {
		width: 48px;
		background: var(--color-clay);
	}
	.arrows {
		position: absolute;
		right: 40px;
		bottom: 28px;
		display: flex;
		gap: 16px;
		transition: opacity 300ms ease;
	}
	.arrows button {
		display: grid;
		place-items: center;
		width: 76px;
		height: 76px;
		border-radius: 50%;
		background: var(--color-card);
		border: 3px solid var(--color-line);
		color: var(--color-cocoa);
	}
	.idle .arrows {
		opacity: 0;
		pointer-events: none;
	}
	.hint {
		position: absolute;
		left: 50%;
		top: 32px;
		transform: translateX(-50%);
		padding: 14px 28px;
		border-radius: 999px;
		background: var(--color-cocoa);
		color: var(--color-cream);
		font-size: 26px;
		font-weight: 700;
		white-space: nowrap;
		/* sits over the phone top for a few seconds: never block taps there */
		pointer-events: none;
	}
	kbd {
		margin: 0 6px 0 18px;
		padding: 2px 12px;
		border-radius: 8px;
		background: rgb(255 255 255 / 0.15);
		font-family: var(--font-heading);
	}
	kbd:first-child {
		margin-left: 0;
	}
	.blank {
		position: absolute;
		inset: 0;
		background: #1d130e;
		opacity: 0;
		pointer-events: none;
		transition: opacity 400ms ease;
	}
	.blank.on {
		opacity: 1;
		pointer-events: auto;
	}
	@media (prefers-reduced-motion: reduce) {
		.dot,
		.blank {
			transition: none;
		}
	}
</style>

<!--
	Speaker view for the pitch deck (opened with S from /pitch). Talks to the deck window over a
	BroadcastChannel: shows the timer against the time budget, notes, what comes next, and lets
	you steer the deck and reset the demo accounts. Share only the deck window, keep this private.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Readiness from '#lib/pitch/Readiness.svelte';
	import {
		CHANNEL,
		PITCH_SECONDS,
		SLIDES,
		type DeckCommand,
		type DeckState
	} from '#lib/pitch/deck.js';

	let deck = $state<DeckState | null>(null);
	let now = $state(Date.now());
	let resetting = $state(false);
	let resetMessage = $state<string | null>(null);
	let channel: BroadcastChannel | undefined;

	const send = (cmd: DeckCommand) => channel?.postMessage(cmd);

	const slide = $derived(deck ? SLIDES[deck.slide] : null);
	const next = $derived(deck ? SLIDES[deck.slide + 1] : null);
	const elapsed = $derived(deck?.startedAt ? Math.max(0, (now - deck.startedAt) / 1000) : 0);
	/** Where we should be by the end of this slide. */
	const budget = $derived(
		deck ? SLIDES.slice(0, deck.slide + 1).reduce((sum, s) => sum + s.seconds, 0) : 0
	);
	const pace = $derived(!deck?.startedAt ? 'idle' : elapsed > budget ? 'behind' : 'ok');

	const clock = (s: number) => {
		const sign = s < 0 ? '−' : '';
		const abs = Math.abs(Math.round(s));
		return `${sign}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;
	};

	async function resetDemo() {
		resetting = true;
		resetMessage = null;
		try {
			const res = await fetch('/pitch/reset', { method: 'POST' });
			if (!res.ok) throw new Error(String(res.status));
			send({ type: 'reload-phone' });
			resetMessage = 'Demo accounts are reset.';
		} catch {
			resetMessage = 'Reset failed. Try npm run demo:reset.';
		} finally {
			resetting = false;
		}
	}

	function onKey(e: KeyboardEvent) {
		if (['ArrowRight', 'PageDown', ' '].includes(e.key)) send({ type: 'go', delta: 1 });
		else if (['ArrowLeft', 'PageUp'].includes(e.key)) send({ type: 'go', delta: -1 });
		else return;
		e.preventDefault();
	}

	onMount(() => {
		channel = new BroadcastChannel(CHANNEL);
		channel.onmessage = (e: MessageEvent<DeckState>) => {
			if (e.data.type === 'state') deck = e.data;
		};
		send({ type: 'hello' });
		const tick = setInterval(() => (now = Date.now()), 250);
		return () => {
			clearInterval(tick);
			channel?.close();
		};
	});
</script>

<svelte:head>
	<title>Speaker view · Charity Cabin</title>
</svelte:head>

<svelte:window onkeydown={onKey} />

<main class="fixed inset-0 overflow-auto bg-cream p-8">
	{#if !deck || !slide}
		<div class="grid h-full place-items-center text-center">
			<div>
				<h1 class="text-4xl">Waiting for the deck</h1>
				<p class="mt-3 text-xl text-mocha">Open /pitch in another window and press S there.</p>
				<div class="mx-auto mt-8 w-[360px] text-left"><Readiness /></div>
			</div>
		</div>
	{:else}
		<div class="mx-auto grid max-w-6xl grid-cols-[1fr_320px] gap-8">
			<section>
				<p class="font-heading text-xl font-semibold text-mocha">
					Slide {deck.slide + 1} / {SLIDES.length}
					{#if slide.steps}· step {deck.step + 1} / {slide.steps + 1}{/if}
				</p>
				<h1 class="mt-1 text-5xl">{slide.title}</h1>
				<ul class="mt-6 flex flex-col gap-4">
					{#each slide.notes as note, i (i)}
						<li class="card p-5 text-2xl leading-snug font-semibold">{note}</li>
					{/each}
				</ul>
				{#if next}
					<p class="mt-8 text-xl text-mocha">
						Next: <span class="font-heading font-semibold text-cocoa">{next.title}</span>
					</p>
				{/if}
			</section>

			<aside class="flex flex-col gap-4">
				<div class="card p-5 text-center">
					<p
						class={[
							'font-heading text-6xl font-semibold tabular-nums',
							pace === 'behind' ? 'text-clay' : 'text-cocoa'
						]}
					>
						{clock(elapsed)}
					</p>
					<p class="mt-1 text-lg font-bold text-mocha">
						of {clock(PITCH_SECONDS)} ·
						{#if pace === 'idle'}starts on the first “next”{:else if pace === 'behind'}{clock(
								elapsed - budget
							)} behind{:else}on time{/if}
					</p>
					<p class="mt-1 text-base text-mocha">This slide: {slide.seconds} s</p>
				</div>

				<div class="grid grid-cols-2 gap-3">
					<Button variant="secondary" onclick={() => send({ type: 'go', delta: -1 })}>
						<Icon name="back" size={22} stroke={2.5} /> Back
					</Button>
					<Button onclick={() => send({ type: 'go', delta: 1 })}>
						Next <Icon name="next" size={22} stroke={2.5} />
					</Button>
				</div>

				<div class="flex flex-col gap-1 card p-4 text-base">
					<p class="font-bold">Phone</p>
					<p class="truncate text-mocha">{deck.phonePath ?? 'not loaded'}</p>
					<div class="mt-2 flex flex-col gap-2">
						<Button variant="secondary" size="sm" onclick={() => send({ type: 'reload-phone' })}>
							Reload phone
						</Button>
						<Button variant="secondary" size="sm" disabled={resetting} onclick={resetDemo}>
							{resetting ? 'Resetting…' : 'Reset demo accounts'}
						</Button>
						<Button variant="ghost" size="sm" onclick={() => send({ type: 'reset-timer' })}>
							Restart timer
						</Button>
					</div>
					{#if resetMessage}<p class="mt-2 text-sm font-bold text-sage">{resetMessage}</p>{/if}
				</div>

				<ol class="flex flex-col gap-1 text-base">
					{#each SLIDES as s, i (s.id)}
						<li>
							<button
								type="button"
								class={[
									'flex w-full justify-between rounded-xl px-3 py-1.5 text-left',
									i === deck.slide ? 'bg-clay font-bold text-white' : 'hover:bg-tile'
								]}
								onclick={() => send({ type: 'goto', slide: i })}
							>
								<span>{i + 1}. {s.title}</span>
								<span class="tabular-nums opacity-70">{s.seconds}s</span>
							</button>
						</li>
					{/each}
				</ol>

				<Readiness />
			</aside>
		</div>
	{/if}
</main>

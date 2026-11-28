<script lang="ts">
	import { enhance } from '$app/forms';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import Button from '#lib/components/Button.svelte';
	import DemoCheckout from '#lib/components/DemoCheckout.svelte';
	import NgoLogo from '#lib/components/NgoLogo.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import SplitSliders from '#lib/components/SplitSliders.svelte';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import { ROOM_BASE_URL } from '#lib/cabin/canvas.js';
	import { MIN_WELCOME_GIFT, formatShare, normalisePercents } from '#lib/domain.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const STEPS = ['Causes', 'Organisations', 'Split', 'Monthly amount'];
	const PRESETS = [10, 20, 50, 150];
	const MATCHES = 4;
	/** Soft background behind each cause icon. */
	const TINTS: Record<string, string> = {
		climate: '#E2EFE4',
		animals: '#F8E4D8',
		education: '#E4E8F8',
		health: '#F9E0E3',
		food: '#FBF0D0',
		oceans: '#DCEEF4',
		inclusion: '#ECE3F6',
		disaster: '#F1E5D8'
	};

	let step = $state(0);
	let causes = $state<string[]>([]);
	/** The suggested NGOs and which of them the user keeps. */
	let matches = $state<string[]>([]);
	let kept = $state<string[]>([]);
	/** Exact shares (sum 100, a third is 33.333) of the kept NGOs, in the order of `chosen`. */
	let shares = $state<number[]>([]);
	let amount = $state(10);
	let custom = $state('');
	let busy = $state(false);
	/** The demo checkout sheet (test card filled in) is open; see `DemoCheckout`. */
	let checkout = $state(false);
	let paymentForm = $state<HTMLFormElement>();
	/** With real Stripe on, the demo checkout skips it (the server allows that only if skippable). */
	const demoIntent = $derived(data.payments.enabled ? 'skip' : 'pay');

	/** Each step slides in from the side we move to (forward: from the right). */
	let shownStep = 0;
	function stepIn(node: Element) {
		const dir = step >= shownStep ? 1 : -1;
		shownStep = step;
		const reduce = prefersReducedMotion.current;
		return fly(node, { x: reduce ? 0 : 36 * dir, duration: reduce ? 120 : 320, easing: cubicOut });
	}

	// every step is a new screen: start it at the top, not where the last one was scrolled to
	$effect(() => {
		void step;
		window.scrollTo({ top: 0 });
	});

	const ngoById = $derived(new Map(data.ngos.map((n) => [n.id, n])));
	const categoryById = $derived(new Map(data.categories.map((c) => [c.id, c])));
	const chosen = $derived(matches.filter((id) => kept.includes(id)));
	const splitRows = $derived(
		chosen.flatMap((id) => {
			const n = ngoById.get(id);
			return n ? [{ id, name: n.shortName, color: n.color, logoUrl: n.logoUrl }] : [];
		})
	);
	const monthly = $derived(custom ? Math.max(0, Math.round(Number(custom)) || 0) : amount);
	/** Other NGOs for the chosen causes that can be added to the four matches. */
	const more = $derived(
		data.ngos.filter((n) => causes.includes(n.categoryId) && !matches.includes(n.id))
	);
	let showMore = $state(false);
	const causeNames = $derived(
		data.categories.filter((c) => causes.includes(c.id)).map((c) => c.name)
	);

	/** Round-robin over the chosen causes (in their display order), then fill up with the rest. */
	function suggest(ids: string[]) {
		const lists = data.categories
			.filter((c) => ids.includes(c.id))
			.map((c) => data.ngos.filter((n) => n.categoryId === c.id));
		const out: string[] = [];
		for (let round = 0; out.length < MATCHES && lists.some((l) => l[round]); round++)
			for (const list of lists) if (list[round] && out.length < MATCHES) out.push(list[round].id);
		for (const n of data.ngos) if (out.length < MATCHES && !out.includes(n.id)) out.push(n.id);
		return out;
	}

	function toggle(list: string[], id: string) {
		return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
	}

	function findNgos() {
		matches = suggest(causes);
		kept = [...matches];
		showMore = false;
		step = 1;
	}

	function toSplit() {
		shares = normalisePercents(chosen.map(() => 0));
		step = 2;
	}

	const euro = (v: number) =>
		`€${v.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

	function listNames(names: string[]) {
		return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
	}
</script>

<svelte:head>
	<title>Set up your cabin · Charity Cabin</title>
	<!-- the cabin comes right after "Start donating": have its art ready -->
	<link rel="prefetch" href={ROOM_BASE_URL} as="image" />
</svelte:head>

{#snippet logo(id: string)}
	{@const ngo = ngoById.get(id)}
	{#if ngo}
		<NgoLogo name={ngo.shortName} logoUrl={ngo.logoUrl} color={ngo.color} />
	{/if}
{/snippet}

<main class="flex flex-1 flex-col px-6 pt-6">
	<header class="mb-7 flex items-center gap-4">
		{#if step === 0}
			<img src="/cabin/logo.svg" alt="Charity Cabin" class="h-9 w-9 shrink-0" />
		{:else}
			<button
				type="button"
				class="-ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-cocoa hover:bg-tile"
				aria-label="Back"
				onclick={() => step--}
			>
				<Icon name="back" size={24} stroke={2.5} />
			</button>
		{/if}
		<ol class="flex flex-1 gap-2" aria-label="Progress">
			{#each STEPS as label, i (label)}
				<li
					class={['h-2.5 flex-1 rounded-full transition-colors', i <= step ? 'bg-clay' : 'bg-sand']}
					aria-current={i === step ? 'step' : undefined}
				>
					<span class="sr-only">{label}</span>
				</li>
			{/each}
		</ol>
		<span class="font-heading font-semibold text-mocha tabular-nums">
			{step + 1} / {STEPS.length}
		</span>
	</header>

	{#key step}
		<div in:stepIn>
			{#if step === 0}
				<h1 class="text-3xl">What do you care about?</h1>
				<p class="mt-2 mb-6 text-mocha">
					Pick at least one cause. We’ll find four NGOs that match.
				</p>
				{#if data.paymentError}
					<p class="-mt-3 mb-6 font-bold text-clay" role="alert">
						The payment did not go through. Nothing was charged, please try again.
					</p>
				{/if}
				<div class="grid grid-cols-2 gap-3">
					{#each data.categories as c (c.id)}
						{@const on = causes.includes(c.id)}
						<button
							type="button"
							class={[
								'relative flex flex-col items-start gap-3 rounded-[18px] border-2 p-4 text-left transition',
								on ? 'border-clay bg-[#F8E9DF]' : 'border-line bg-card'
							]}
							aria-pressed={on}
							onclick={() => (causes = toggle(causes, c.id))}
						>
							<span
								class="grid h-11 w-11 place-items-center rounded-xl text-cocoa"
								style:background={TINTS[c.id] ?? '#FBE9D4'}
							>
								<Icon name={c.icon as IconName} size={22} />
							</span>
							<span class="font-heading text-lg leading-tight font-semibold">{c.name}</span>
							{#if on}
								<span
									class="absolute top-3 right-3 grid h-7 w-7 place-items-center rounded-full bg-clay text-white"
								>
									<Icon name="check" size={16} stroke={3} />
								</span>
							{/if}
						</button>
					{/each}
				</div>
			{:else if step === 1}
				<h1 class="text-3xl">Your {matches.length === MATCHES ? 'four ' : ''}matches</h1>
				<p class="mt-2 mb-6 text-mocha">
					{#if causeNames.length}Based on {listNames(causeNames)}.{/if}
					Keep the ones you want to support.
				</p>
				<div class="flex flex-col gap-3">
					{#each matches as id (id)}
						{@const ngo = ngoById.get(id)}
						{@const on = kept.includes(id)}
						{#if ngo}
							<button
								type="button"
								class={[
									'flex items-center gap-4 rounded-[18px] border-2 p-4 text-left transition',
									on ? 'border-clay bg-card' : 'border-line bg-[#FBF1E4]'
								]}
								aria-pressed={on}
								onclick={() => (kept = toggle(kept, id))}
							>
								{@render logo(id)}
								<span class="min-w-0 flex-1">
									<span class="block font-heading text-lg leading-tight font-semibold">
										{ngo.shortName}
									</span>
									<span class="mt-1 block text-sm leading-snug text-mocha">{ngo.tagline}</span>
									<span
										class="mt-2 inline-block rounded-full border-2 border-line bg-cream px-2.5 py-0.5 text-xs font-bold text-mocha"
									>
										{categoryById.get(ngo.categoryId)?.name}
									</span>
								</span>
								<span
									class={[
										'grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 transition',
										on ? 'border-clay bg-clay text-white' : 'border-line bg-white'
									]}
								>
									{#if on}<Icon name="check" size={18} stroke={3} />{/if}
								</span>
							</button>
						{/if}
					{/each}
				</div>
				{#if more.length}
					{#if showMore}
						<h2 class="mt-8 mb-3 text-xl">More for your causes</h2>
						<ul class="flex flex-col gap-2">
							{#each more as ngo (ngo.id)}
								<li>
									<button
										type="button"
										class="flex w-full items-center gap-3 rounded-[18px] border-2 border-line bg-card p-3 text-left"
										onclick={() => {
											matches = [...matches, ngo.id];
											kept = [...kept, ngo.id];
										}}
									>
										{@render logo(ngo.id)}
										<span class="min-w-0 flex-1">
											<span class="block font-heading leading-tight font-semibold">
												{ngo.shortName}
											</span>
											<span class="block truncate text-sm text-mocha">{ngo.tagline}</span>
										</span>
										<span class="sr-only">Add</span>
										<Icon name="plus" size={20} class="shrink-0 text-clay" />
									</button>
								</li>
							{/each}
						</ul>
					{:else}
						<button
							type="button"
							class="mx-auto mt-5 flex items-center gap-1.5 font-bold text-clay"
							onclick={() => (showMore = true)}
						>
							<Icon name="plus" size={18} /> Show {more.length} more for your causes
						</button>
					{/if}
				{/if}
			{:else if step === 2}
				<h1 class="text-3xl">Share your 100%</h1>
				<p class="mt-2 mb-6 text-mocha">
					{#if chosen.length > 1}
						Drag a slider and the others adjust, so it always adds up to 100%.
					{:else}
						All of your donation goes to {ngoById.get(chosen[0])?.shortName}.
					{/if}
				</p>
				<SplitSliders rows={splitRows} bind:shares />
			{:else}
				<h1 class="text-3xl">How much each month?</h1>
				<p class="mt-2 text-mocha">Pick an amount. You can change or pause it anytime.</p>
				<p class="mt-6 text-center font-heading text-7xl leading-none font-semibold tabular-nums">
					€{monthly}
				</p>
				<p class="mt-2 mb-6 text-center font-bold text-mocha">per month</p>
				<div class="grid grid-cols-4 gap-2.5">
					{#each PRESETS as p (p)}
						{@const on = !custom && amount === p}
						<button
							type="button"
							class={[
								'rounded-2xl border-2 py-3.5 font-heading text-xl font-semibold transition',
								on ? 'border-clay bg-[#F8E9DF]' : 'border-line bg-card'
							]}
							aria-pressed={on}
							onclick={() => {
								amount = p;
								custom = '';
							}}
						>
							€{p}
						</button>
					{/each}
				</div>
				<label
					class={[
						'mt-3 flex items-center gap-2 rounded-2xl border-2 bg-card py-1.5 pr-2 pl-5 transition',
						custom ? 'border-clay' : 'border-line'
					]}
				>
					<span class="flex-1 font-bold text-mocha">Other amount</span>
					<span class="font-heading font-semibold">€</span>
					<input
						type="number"
						min="1"
						max="1000"
						inputmode="numeric"
						placeholder="–"
						bind:value={custom}
						class="w-20 border-0! bg-transparent! text-right font-heading text-lg font-semibold focus:ring-0"
					/>
				</label>

				<div class="mt-3 card rounded-[18px] p-5">
					<p class="mb-3 text-sm font-extrabold tracking-widest text-mocha uppercase">
						Where it goes
					</p>
					<ul class="flex flex-col gap-2.5">
						{#each chosen as id, i (id)}
							{@const ngo = ngoById.get(id)}
							{#if ngo && shares[i] > 0}
								<li class="flex items-center gap-3">
									<span class="h-3 w-3 shrink-0 rounded-full" style:background={ngo.color}></span>
									<span class="min-w-0 flex-1 truncate font-semibold">
										{ngo.shortName} <span class="ml-1 text-mocha">{formatShare(shares[i])}</span>
									</span>
									<span class="font-bold tabular-nums">{euro((monthly * shares[i]) / 100)}</span>
								</li>
							{/if}
						{/each}
					</ul>
				</div>
			{/if}
		</div>
	{/key}

	<footer class="sticky bottom-0 mt-auto bg-cream pt-6 pb-6">
		{#if step === 0}
			<p class="mb-3 text-center font-bold text-mocha">
				{causes.length
					? `${causes.length} ${causes.length === 1 ? 'cause' : 'causes'} selected`
					: 'Pick at least one cause'}
			</p>
			<Button block onclick={findNgos} disabled={!causes.length}>Find my NGOs</Button>
		{:else if step === 1}
			<p class="mb-3 text-center font-bold text-mocha">
				{kept.length} of {matches.length} selected
			</p>
			<Button block onclick={toSplit} disabled={!kept.length}>Split my donation</Button>
		{:else if step === 2}
			<Button block onclick={() => (step = 3)}>Continue</Button>
		{:else}
			<div class="mb-3 flex items-center gap-3 rounded-2xl bg-tile px-4 py-3">
				<Glimmer size={32} animated />
				<p class="text-sm leading-snug">
					<span class="font-bold">
						Welcome gift: {Math.max(MIN_WELCOME_GIFT, monthly)} glimmers
					</span>
					right away to decorate your cabin, then {monthly} glimmers every month.
				</p>
			</div>
			<p class="mb-3 flex items-center justify-center gap-1.5 text-xs text-mocha">
				<Icon name="lock" size={14} /> Secure payment with Stripe
			</p>
			<form
				method="POST"
				bind:this={paymentForm}
				use:enhance={() => {
					busy = true;
					return async ({ update }) => {
						// never leave the button stuck on "busy", even if the next page fails to load
						try {
							await update();
						} finally {
							busy = false;
							checkout = false;
						}
					};
				}}
			>
				<!-- next to the button, so it is seen even on a short screen -->
				{#if form?.error}
					<p class="mb-3 text-center font-bold text-clay" role="alert">{form.error}</p>
				{/if}
				{#each chosen as id, i (id)}
					<input type="hidden" name="ngo" value={id} />
					<input type="hidden" name="weight" value={shares[i]} />
				{/each}
				<input type="hidden" name="amount" value={monthly} />
				<input type="hidden" name="intent" value={checkout ? demoIntent : 'pay'} />
				{#if data.payments.enabled && !data.payments.skippable}
					<Button type="submit" block disabled={busy || monthly < 1 || monthly > 1000}>
						Continue to payment
					</Button>
				{:else}
					<!-- demo: the payment step as a quick checkout with Stripe's test card -->
					<Button
						type="button"
						block
						disabled={busy || monthly < 1 || monthly > 1000}
						onclick={() => (checkout = true)}
					>
						Continue to payment
					</Button>
					{#if data.payments.enabled}
						<Button type="submit" variant="ghost" size="sm" block class="mt-2" disabled={busy}>
							Pay on Stripe Checkout instead
						</Button>
					{/if}
				{/if}
			</form>
			{#if checkout}
				<DemoCheckout
					amount={monthly}
					organisations={chosen.filter((_, i) => shares[i] > 0).length}
					onconfirm={() => paymentForm?.requestSubmit()}
					oncancel={() => (checkout = false)}
				/>
			{/if}
		{/if}
	</footer>
</main>

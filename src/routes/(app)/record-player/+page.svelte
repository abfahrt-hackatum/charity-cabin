<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { resolve } from '$app/paths';
	import { glimmers } from '#lib/domain.js';
	import Button from '#lib/components/Button.svelte';
	import Carousel from '#lib/components/Carousel.svelte';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import GlimmerPill from '#lib/components/GlimmerPill.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoLine from '#lib/components/InfoLine.svelte';
	import ItemSheet from '#lib/components/ItemSheet.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Tabs from '#lib/components/Tabs.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import Vinyl from '#lib/components/Vinyl.svelte';
	import VinylCover from '#lib/components/VinylCover.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type Entry = (typeof data.store)[number];

	// uncollected glimmers count too: buying collects them first
	const balance = $derived(data.wallet.spendable);
	// open the collection when the store has nothing left to offer
	let tab = $state<'store' | 'collection'>(
		untrack(() => (data.collection.length && !data.store.length ? 'collection' : 'store'))
	);
	let selectedId = $state<string | null>(null);
	let busy = $state(false);
	let error = $state<string | null>(null);
	let toast = $state<string | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	/** Vinyl just bought: its tile in "My vinyls" is highlighted. */
	let fresh = $state<string | null>(null);

	const playing = $derived(data.collection.find((v) => v.id === data.onPlayer) ?? null);
	const selected = $derived(
		[...data.store, ...data.collection].find((v) => v.id === selectedId) ?? null
	);
	const selectedOwned = $derived(!!selected && data.collection.some((v) => v.id === selected.id));

	function select(id: string | null) {
		selectedId = id;
		error = null;
		if (id) toast = null;
	}

	function showToast(message: string) {
		toast = message;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = null), 3500);
	}

	/** Shared submit handler: play redirects to the room; buy and stop stay here. */
	const submit: SubmitFunction = () => {
		busy = true;
		error = null;
		return async ({ update, result }) => {
			await update();
			busy = false;
			if (result.type === 'failure')
				error =
					typeof result.data?.error === 'string' ? result.data.error : 'Something went wrong.';
			else if (result.type === 'success' && typeof result.data?.bought === 'string') {
				// a bought vinyl lands in the collection, ready to put on the player
				const title = selected?.title ?? 'The vinyl';
				select(null);
				fresh = result.data.bought;
				tab = 'collection';
				showToast(`${title} is now in My vinyls`);
			} else if (result.type === 'success' && result.data?.stopped) {
				select(null);
				showToast('The record player is quiet now');
			}
		};
	};
</script>

<svelte:head><title>Vinyls · Charity Cabin</title></svelte:head>

<main class="flex min-h-dvh flex-col px-5 pt-6 pb-10" class:pb-80={selected}>
	<PageHeader title="Vinyls" back={resolve('/(app)/room')}>
		{#snippet aside()}<GlimmerPill amount={balance} />{/snippet}
	</PageHeader>

	<!-- the player: what's on it -->
	<section class="mt-4 flex items-center gap-4 card p-4" aria-live="polite">
		<div class="grid h-32 w-32 shrink-0 place-items-center rounded-full bg-tile">
			<Vinyl vinyl={playing} spinning={!!playing} class="h-28 w-28" />
		</div>
		<div class="min-w-0">
			{#if playing}
				<p class="text-xs font-extrabold tracking-wide text-mocha uppercase">Now spinning</p>
				<p class="font-heading text-xl leading-tight font-semibold">{playing.title}</p>
				<p class="text-sm text-mocha">by {playing.ngoName}</p>
			{:else}
				<p class="font-heading text-xl leading-tight font-semibold">The player is quiet</p>
				<p class="text-sm text-mocha">
					Put a vinyl from My vinyls on it and it spins in your cabin.
				</p>
			{/if}
		</div>
	</section>

	<div class="mt-6">
		<Tabs
			label="Vinyls"
			bind:value={tab}
			tabs={[
				{ id: 'store', label: 'Vinyl store' },
				{
					id: 'collection',
					label: data.collection.length ? `My vinyls (${data.collection.length})` : 'My vinyls'
				}
			]}
		/>
	</div>

	{#if tab === 'store'}
		<p class="mt-4 text-mocha">Records from the NGOs you support. They’re only for your player.</p>
		{#if data.wallet.claimable > 0}
			<p class="mt-2 flex items-center gap-2 text-sm font-bold text-mocha">
				<Glimmer size={16} />
				Includes {data.wallet.claimable} new glimmers, collected when you buy.
			</p>
		{/if}
		{#if data.store.length === 0}
			<div class="mt-10 flex flex-col items-center gap-3 text-center">
				<Icon name="disc" size={40} class="text-caramel" />
				<p class="font-heading text-xl font-semibold">
					{data.collection.length ? 'You have them all!' : 'No vinyls yet'}
				</p>
				<p class="text-mocha">
					{data.collection.length
						? 'You own the vinyl of every NGO you support.'
						: 'Each NGO you support brings its own vinyl.'}
				</p>
			</div>
		{:else}
			<div class="-mx-5 mt-2">
				<Carousel items={data.store} label="Vinyls">
					{#snippet card(v: Entry, active: boolean)}
						<article class="flex flex-col card p-3 shadow-warm">
							<button
								type="button"
								class="relative block text-left"
								tabindex={active ? 0 : -1}
								aria-label="Buy {v.title}"
								onclick={() => select(v.id)}
							>
								<VinylCover vinyl={v} class="aspect-square w-full" />
								<span
									class="absolute top-2 left-2 rounded-full px-2.5 py-1 text-xs font-extrabold text-white"
									style:background={v.color}
								>
									{v.ngoName}
								</span>
							</button>
							<h2 class="mt-3 text-xl leading-tight">{v.title}</h2>
							<p class="mt-0.5 line-clamp-2 min-h-[2.5em] text-sm text-mocha">{v.description}</p>
							<p
								class="mt-2 flex items-center gap-1.5 font-bold"
								class:text-mocha={v.price > balance}
							>
								<Glimmer size={20} muted={v.price > balance} />
								{v.price}
								{#if v.price > balance}
									<span class="text-sm font-semibold text-mocha">
										· need {v.price - balance} more
									</span>
								{/if}
							</p>
							<Button
								size="sm"
								variant={v.price > balance ? 'secondary' : 'primary'}
								class="mt-3"
								tabindex={active ? 0 : -1}
								onclick={() => select(v.id)}
							>
								Buy
							</Button>
						</article>
					{/snippet}
				</Carousel>
			</div>
		{/if}
	{:else if data.collection.length === 0}
		<div class="mt-10 flex flex-col items-center gap-3 text-center">
			<Icon name="disc" size={40} class="text-caramel" />
			<p class="font-heading text-xl font-semibold">Your collection is empty</p>
			<p class="text-mocha">Vinyls you buy end up here, ready to play.</p>
			<Button variant="secondary" onclick={() => (tab = 'store')}>Browse the vinyl store</Button>
		</div>
	{:else}
		<ul class="mt-4 grid grid-cols-2 gap-3">
			{#each data.collection as v (v.id)}
				<li>
					<button
						type="button"
						class={[
							'flex w-full flex-col card p-2 text-left transition active:translate-y-[2px]',
							(v.id === selectedId || v.id === fresh) && 'border-clay'
						]}
						aria-label="{v.title} by {v.ngoName}{v.id === data.onPlayer ? ', on the player' : ''}"
						onclick={() => select(v.id === selectedId ? null : v.id)}
					>
						<VinylCover vinyl={v} class="aspect-square w-full" />
						<span class="mt-2 truncate px-1 font-bold">{v.title}</span>
						<span class="flex items-center justify-between gap-1 px-1 pb-1 text-xs text-mocha">
							<span class="truncate">{v.ngoName}</span>
							{#if v.id === data.onPlayer}
								<span class="flex shrink-0 items-center gap-1 font-bold text-sage">
									<Icon name="disc" size={14} /> Playing
								</span>
							{/if}
						</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if toast && !selected}
		<div
			class="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] mx-auto w-full max-w-[440px] px-4"
		>
			<Toast message={toast} />
		</div>
	{/if}
</main>

{#if selected}
	<ItemSheet
		floating
		title={selected.title}
		price={selectedOwned ? null : selected.price}
		priceMuted={!selectedOwned && balance < selected.price}
		description={selected.description}
		label="{selected.title}: {selectedOwned ? 'play' : 'buy'}"
	>
		{#snippet badge()}
			<p class="mb-1 text-xs font-extrabold" style:color={selected.color}>
				{selected.ngoName} vinyl
			</p>
		{/snippet}
		{#snippet details()}
			{#if selectedOwned}
				<InfoLine icon="check">In your collection</InfoLine>
			{:else if balance >= selected.price}
				<InfoLine icon="disc">
					It goes into My vinyls · you’ll have {glimmers(balance - selected.price)} left
				</InfoLine>
			{:else}
				<InfoLine icon="disc">It goes into My vinyls, ready for your record player</InfoLine>
			{/if}
			{#if error}<p class="mt-3 font-bold text-clay" role="alert">{error}</p>{/if}
		{/snippet}
		{#snippet actions()}
			{#if selectedOwned && selected.id === data.onPlayer}
				<form method="POST" action="?/stop" class="w-full" use:enhance={submit}>
					<Button type="submit" variant="secondary" block disabled={busy}>
						Take it off the player
					</Button>
				</form>
			{:else if selectedOwned}
				<form method="POST" action="?/play" class="w-full" use:enhance={submit}>
					<input type="hidden" name="vinyl" value={selected.id} />
					<Button type="submit" block disabled={busy}>Put on the player</Button>
				</form>
			{:else if balance < selected.price}
				<Button block disabled>Need {glimmers(selected.price - balance)} more</Button>
			{:else}
				<form method="POST" action="?/buy" class="w-full" use:enhance={submit}>
					<input type="hidden" name="vinyl" value={selected.id} />
					<Button type="submit" block disabled={busy}>Buy</Button>
				</form>
			{/if}
			<Button variant="ghost" onclick={() => select(null)}>Not now</Button>
		{/snippet}
	</ItemSheet>
{/if}

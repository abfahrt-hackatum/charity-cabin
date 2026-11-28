<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { CARD_H, CARD_W, canvasToBlob, renderShareCard } from '#lib/cabin/shareCard.js';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const FILE_NAME = 'my-charity-cabin.png';
	const SHARE_TEXT = 'My cozy Charity Cabin grows with every monthly donation. Build yours too!';

	let file = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let failed = $state(false);
	let canShare = $state(false);
	let note = $state<string | null>(null);

	onMount(() => {
		let url: string | undefined;
		renderShareCard(data.layers, data.stats)
			.then(canvasToBlob)
			.then((blob) => {
				file = new File([blob], FILE_NAME, { type: 'image/png' });
				url = URL.createObjectURL(blob);
				preview = url;
				canShare = !!navigator.canShare?.({ files: [file] });
			})
			.catch(() => (failed = true));
		return () => url && URL.revokeObjectURL(url);
	});

	async function share() {
		if (!file) return;
		try {
			await navigator.share({ files: [file], title: 'My Charity Cabin', text: SHARE_TEXT });
		} catch (e) {
			if ((e as Error).name !== 'AbortError') save();
		}
	}

	function save() {
		if (!preview) return;
		const a = document.createElement('a');
		a.href = preview;
		a.download = FILE_NAME;
		a.click();
		note = 'Saved! Post it to your story and tag your friends.';
	}
</script>

<svelte:head><title>Share your cabin · Charity Cabin</title></svelte:head>

<main class="flex min-h-dvh flex-col px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
	<PageHeader
		title="Share your cabin"
		back={resolve('/(app)/impact')}
		backLabel="Back to your impact"
	/>
	<p class="mt-2 text-mocha">Show your friends what your monthly giving has built so far.</p>

	<div class="mt-5 flex flex-1 items-start justify-center">
		<div
			class="relative w-full max-w-[min(100%,calc((100dvh-17rem)*9/16))] overflow-hidden rounded-room bg-sand shadow-warm"
			style:aspect-ratio="{CARD_W} / {CARD_H}"
		>
			{#if preview}
				<img
					src={preview}
					alt="Your share card: your cabin and your giving so far"
					class="h-full w-full"
				/>
			{:else}
				<div class="absolute inset-0 grid place-items-center text-center text-mocha">
					{#if failed}
						<p class="px-6 font-bold">Sorry, the card couldn't be drawn. Please try again.</p>
					{:else}
						<p class="flex items-center gap-2 font-bold">
							<Icon name="sparkle" class="animate-spin text-mustard" /> Painting your cabin…
						</p>
					{/if}
				</div>
			{/if}
		</div>
	</div>

	<div class="mt-5 flex flex-col gap-3">
		{#if canShare}
			<button
				class="flex items-center justify-center gap-2 rounded-full bg-clay px-5 py-3.5 font-heading text-lg font-semibold text-white shadow-press transition active:translate-y-[5px] active:shadow-none disabled:opacity-60"
				onclick={share}
				disabled={!file}
			>
				<Icon name="share" size={20} /> Share with friends
			</button>
		{/if}
		<button
			class={[
				'flex items-center justify-center gap-2 rounded-full px-5 py-3.5 font-heading text-lg font-semibold transition active:translate-y-[5px] active:shadow-none disabled:opacity-60',
				canShare
					? 'border-2 border-line bg-card text-cocoa shadow-[0_5px_0_0_var(--color-line)]'
					: 'bg-clay text-white shadow-press'
			]}
			onclick={save}
			disabled={!preview}
		>
			<Icon name="download" size={20} /> Save image
		</button>
		{#if note}<p class="text-center text-sm font-bold text-mocha" role="status">{note}</p>{/if}
	</div>
</main>

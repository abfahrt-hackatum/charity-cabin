<script lang="ts">
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Carousel from '#lib/components/Carousel.svelte';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import GlimmerPill from '#lib/components/GlimmerPill.svelte';
	import ItemThumb from '#lib/components/ItemThumb.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { itemBox } from '#lib/cabin/canvas.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type Offer = (typeof data.offers)[number];
	const balance = $derived(data.wallet.balance);
</script>

<svelte:head><title>Shop · Charity Cabin</title></svelte:head>

<main class="flex min-h-dvh flex-col px-5 pt-6 pb-10">
	<PageHeader title="Shop" back={resolve('/(app)/room')}>
		{#snippet aside()}<GlimmerPill amount={balance} />{/snippet}
	</PageHeader>
	<p class="mt-2 text-mocha">
		Today’s picks for Mochi’s cabin. When you buy one, a new item takes its place.
	</p>

	{#if data.offers.length === 0}
		<div class="mt-16 flex flex-col items-center gap-3 text-center">
			<img src="/cabin/logo.svg" alt="" class="h-14 w-14" />
			<p class="font-heading text-xl font-semibold">Your cabin is complete!</p>
			<p class="text-mocha">New items arrive as you keep giving and unlock NGO exclusives.</p>
		</div>
	{:else}
		<div class="-mx-5 mt-4">
			<Carousel items={data.offers} label="Shop items">
				{#snippet card(item: Offer, active: boolean)}
					<article class="flex flex-col card p-3 shadow-warm">
						<a
							href={resolve('/(app)/shop/[id]', { id: item.id })}
							class="relative block"
							tabindex={active ? 0 : -1}
							aria-label="Preview {item.name}"
						>
							<ItemThumb
								layerUrl={item.layerUrl}
								thumbUrl={item.thumbUrl}
								box={itemBox(item)}
								name={item.name}
								class="aspect-square"
							/>
							{#if item.loyalty}
								<span
									class="absolute top-2 left-2 rounded-full px-2.5 py-1 text-xs font-extrabold text-white"
									style:background={item.loyalty.ngoColor}
								>
									{item.loyalty.ngoName} exclusive
								</span>
							{/if}
						</a>
						<h2 class="mt-3 text-xl leading-tight">{item.name}</h2>
						<p class="mt-0.5 line-clamp-2 min-h-[2.5em] text-sm text-mocha">{item.description}</p>
						<p
							class="mt-2 flex items-center gap-1.5 font-bold"
							class:text-mocha={item.price > balance}
						>
							<Glimmer size={20} muted={item.price > balance} />
							{item.price}
							{#if item.price > balance}
								<span class="text-sm font-semibold text-mocha">
									· need {item.price - balance} more
								</span>
							{/if}
						</p>
						<Button
							href={resolve('/(app)/shop/[id]', { id: item.id })}
							size="sm"
							variant={item.price > balance ? 'secondary' : 'primary'}
							class="mt-3"
							tabindex={active ? 0 : -1}
						>
							Preview in my cabin
						</Button>
					</article>
				{/snippet}
			</Carousel>
		</div>
	{/if}
</main>

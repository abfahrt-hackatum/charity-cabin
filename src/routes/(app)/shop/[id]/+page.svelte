<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoLine from '#lib/components/InfoLine.svelte';
	import ItemSheet from '#lib/components/ItemSheet.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import Room from '#lib/components/Room.svelte';
	import { itemBox } from '#lib/cabin/canvas.js';
	import { glimmers } from '#lib/domain.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);

	const item = $derived(data.item);
	const balance = $derived(data.wallet.balance);
	const box = $derived(itemBox(item));
	const layers = $derived([
		...data.layers.filter((l) => l.id !== item.id),
		{ id: item.id, url: item.layerUrl, name: item.name, z: item.z, box }
	]);
	const locked = $derived(!!item.loyalty && !item.loyalty.unlocked);
	const tooPricey = $derived(!item.owned && balance < item.price);
</script>

<svelte:head><title>{item.name} · Shop · Charity Cabin</title></svelte:head>

<main class="flex min-h-dvh flex-col pt-6">
	<div class="px-5">
		<PageHeader title="Preview" back={resolve('/(app)/shop')} backLabel="Back to the shop" />
	</div>

	<div class="mt-3 px-1">
		<Room {layers} outline={item.owned ? null : box} />
	</div>

	<ItemSheet
		title={item.name}
		price={item.price}
		priceMuted={tooPricey}
		description={item.description}
	>
		{#snippet badge()}
			{#if item.loyalty}
				<span
					class="mb-1 inline-block rounded-full px-2 py-0.5 text-xs font-extrabold text-white"
					style:background={item.loyalty.ngoColor}
				>
					{item.loyalty.ngoName} exclusive
				</span>
			{/if}
		{/snippet}
		{#snippet details()}
			{#if item.loyalty}
				<div class="mt-4 rounded-card bg-tile p-3">
					<div class="mb-1.5 flex justify-between text-sm font-bold">
						<span>
							{item.loyalty.months} of {item.loyalty.required} months with {item.loyalty.ngoName}
						</span>
						{#if !locked}<span class="text-sage">Unlocked</span>{/if}
					</div>
					<ProgressBar
						value={item.loyalty.ratio}
						color={item.loyalty.ngoColor}
						label="Loyalty progress"
					/>
				</div>
			{/if}
			{#if !item.owned}
				<InfoLine icon="pin">
					It has its own spot in your cabin{#if balance >= item.price && !locked}
						&nbsp;· you’ll have {glimmers(balance - item.price)} left{/if}
				</InfoLine>
			{/if}
			{#if form?.error}<p class="mt-3 font-bold text-clay" role="alert">{form.error}</p>{/if}
		{/snippet}
		{#snippet actions()}
			{#if item.owned}
				<Button href={resolve('/(app)/room')} variant="secondary" block>
					<Icon name="check" size={18} /> Already in your cabin
				</Button>
			{:else if locked}
				<Button block disabled>
					<Icon name="lock" size={18} /> Unlocks in {item.loyalty?.remaining} month{item.loyalty
						?.remaining === 1
						? ''
						: 's'}
				</Button>
			{:else if !item.available && data.parentName}
				<Button block disabled>Needs the {data.parentName} first</Button>
			{:else if balance < item.price}
				<Button block disabled>Need {glimmers(item.price - balance)} more</Button>
			{:else}
				<form
					method="POST"
					action="?/buy"
					class="w-full"
					use:enhance={() => {
						busy = true;
						return async ({ update }) => {
							await update();
							busy = false;
						};
					}}
				>
					<Button type="submit" block disabled={busy}>Buy and place</Button>
				</form>
			{/if}
			<Button href={resolve('/(app)/shop')} variant="ghost">Not now</Button>
		{/snippet}
	</ItemSheet>
</main>

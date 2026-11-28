<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import InfoLine from '#lib/components/InfoLine.svelte';
	import ItemSheet from '#lib/components/ItemSheet.svelte';
	import NgoExclusive from '#lib/components/NgoExclusive.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Room from '#lib/components/Room.svelte';
	import { glimmers, tokensPerDay } from '#lib/domain.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);

	const item = $derived(data.item);
	// uncollected glimmers count too: buying collects them first
	const balance = $derived(data.wallet.spendable);
	const box = $derived(item.art.box);
	// an owned item is already in the room (at its current level)
	const layers = $derived(
		item.owned
			? data.layers
			: [...data.layers, { id: item.id, url: item.art.url, name: item.name, z: item.z, box }]
	);
	const locked = $derived(!!item.loyalty && !item.loyalty.unlocked);
	const tooPricey = $derived(!item.owned && balance < item.price);
	/** Days of giving until the user can afford the item at their monthly amount. */
	const daysToAfford = $derived.by(() => {
		const perDay = tokensPerDay(data.user.monthlyAmount);
		return perDay > 0 ? Math.ceil((item.price - balance) / perDay) : null;
	});
	const wait = (days: number) =>
		days <= 1
			? 'tomorrow'
			: days < 45
				? `in about ${days} days`
				: `in about ${Math.round(days / 30)} months`;
</script>

<svelte:head><title>{item.name} · Shop · Charity Cabin</title></svelte:head>

<main class="flex min-h-dvh flex-col pt-6">
	<div class="px-5">
		<PageHeader title="Preview" back={resolve('/(app)/shop')} backLabel="Back to the shop" />
	</div>

	<!-- the room fills the space above the sheet -->
	<div class="flex flex-1 items-center px-1 py-3">
		<Room {layers} outline={item.owned ? null : box} />
	</div>

	<ItemSheet
		title={item.name}
		price={item.price}
		priceMuted={tooPricey}
		description={item.description}
	>
		{#snippet details()}
			{#if item.loyalty}
				<NgoExclusive
					ngoName={item.loyalty.ngoName}
					logoUrl={item.loyalty.ngoLogoUrl}
					color={item.loyalty.ngoColor}
					requiredMonths={item.loyalty.required}
					months={item.loyalty.months}
				/>
			{/if}
			{#if !item.owned && !locked && item.available}
				{#if balance >= item.price}
					<InfoLine icon="sparkle">You’ll have {glimmers(balance - item.price)} left</InfoLine>
				{:else if daysToAfford}
					<InfoLine icon="clock">
						At your monthly donation you can buy it {wait(daysToAfford)}
					</InfoLine>
				{/if}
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
							try {
								await update();
							} finally {
								busy = false;
							}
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

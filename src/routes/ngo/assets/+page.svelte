<script lang="ts">
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import ItemThumb from '#lib/components/ItemThumb.svelte';
	import { itemBox } from '#lib/cabin/canvas.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Rewards · NGO studio</title></svelte:head>

<div class="flex items-center justify-between">
	<h1 class="text-2xl">Loyalty rewards</h1>
	<Button href={resolve('/ngo/assets/new')} size="sm"><Icon name="plus" size={16} /> New</Button>
</div>
<p class="mt-1 text-sm text-mocha">
	Exclusive cabin items that unlock after supporters give to {data.ngo.shortName} for a number of months.
</p>

<ul class="mt-4 grid grid-cols-2 gap-3">
	{#each data.items as item (item.id)}
		<li>
			<a
				href={resolve('/ngo/assets/[id]', { id: item.id })}
				class={[
					'flex h-full flex-col card p-2.5 hover:border-caramel',
					!item.active && 'opacity-60'
				]}
			>
				<ItemThumb
					layerUrl={item.layerUrl}
					thumbUrl={item.thumbUrl}
					box={itemBox(item)}
					class="aspect-[4/3]"
					name={item.name}
				/>
				<p class="mt-2 leading-tight font-bold">{item.name}</p>
				<p class="mt-1 flex items-center gap-1 text-sm text-mocha">
					<Icon name="calendar" size={15} />
					{item.requiredMonths} months
				</p>
				<p class="flex items-center gap-1 text-sm text-mocha">
					<Glimmer size={14} />
					{item.price} · {item.owners} owned
				</p>
				{#if !item.active}<p class="mt-1 text-xs font-bold text-clay">Hidden from shop</p>{/if}
			</a>
		</li>
	{:else}
		<li class="col-span-2 mt-6 text-center text-mocha">
			No rewards yet. Create one to thank long-term supporters.
		</li>
	{/each}
</ul>

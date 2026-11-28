<script lang="ts" generics="T extends { id: string }">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let {
		items,
		card,
		label = 'Items'
	}: {
		items: T[];
		/** Renders one card; `active` is true for the centered card. */
		card: Snippet<[T, boolean]>;
		label?: string;
	} = $props();

	let scroller: HTMLDivElement;
	let scrollLeft = $state(0);
	let width = $state(0);
	/** Card width as a fraction of the carousel width. */
	const CARD = 0.68;
	const step = $derived(width * CARD);
	const position = $derived(step ? scrollLeft / step : 0);
	const active = $derived(Math.min(items.length - 1, Math.max(0, Math.round(position))));

	function go(index: number) {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		scroller.scrollTo({ left: index * step, behavior: reduce ? 'auto' : 'smooth' });
	}

	function style(i: number) {
		const d = Math.min(1, Math.abs(i - position));
		return `transform: scale(${1 - d * 0.14}); opacity: ${1 - d * 0.45}`;
	}
</script>

<section aria-roledescription="carousel" aria-label={label} class="relative">
	<div
		bind:this={scroller}
		bind:clientWidth={width}
		onscroll={() => (scrollLeft = scroller.scrollLeft)}
		class="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain py-4"
		style:padding-inline="{((1 - CARD) / 2) * 100}%"
	>
		{#each items as item, i (item.id)}
			<div
				class="shrink-0 snap-center transition-transform duration-100 ease-out"
				style:width="{CARD * 100}%"
				style={style(i)}
				role="group"
				aria-roledescription="slide"
				aria-label="{i + 1} of {items.length}"
				aria-hidden={i !== active}
				inert={i !== active}
			>
				{@render card(item, i === active)}
			</div>
		{/each}
	</div>

	{#if items.length > 1}
		<div class="mt-1 flex items-center justify-center gap-4">
			<button
				type="button"
				class="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-card text-mocha disabled:opacity-30"
				aria-label="Previous item"
				disabled={active === 0}
				onclick={() => go(active - 1)}
			>
				<Icon name="back" size={18} />
			</button>
			<div class="flex gap-2">
				{#each items as item, i (item.id)}
					<button
						type="button"
						class={[
							'h-2.5 rounded-full transition-all',
							i === active ? 'w-6 bg-clay' : 'w-2.5 bg-caramel/50'
						]}
						aria-label="Show item {i + 1}"
						aria-current={i === active ? 'true' : undefined}
						onclick={() => go(i)}
					></button>
				{/each}
			</div>
			<button
				type="button"
				class="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-card text-mocha disabled:opacity-30"
				aria-label="Next item"
				disabled={active === items.length - 1}
				onclick={() => go(active + 1)}
			>
				<Icon name="next" size={18} />
			</button>
		</div>
	{/if}
</section>

<style>
	.no-scrollbar {
		scrollbar-width: none;
	}
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
</style>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Glimmer from './Glimmer.svelte';

	/**
	 * Bottom sheet for spending glimmers on an item (buying in the shop preview, upgrading in the
	 * room). Same layout for every "spend" action: title + price, description, details, actions.
	 */
	let {
		title,
		price,
		priceMuted = false,
		description,
		badge,
		details,
		actions,
		floating = false,
		label
	}: {
		title: string;
		/** Glimmer cost shown top right (omit when nothing can be bought). */
		price?: number | null;
		/** Grey out the price when the user can't afford it. */
		priceMuted?: boolean;
		description?: string;
		/** Small line above the title (e.g. "WWF exclusive", level dots). */
		badge?: Snippet;
		/** Extra rows between description and actions (progress, info line, errors). */
		details?: Snippet;
		actions: Snippet;
		/** Overlay at the bottom of the screen instead of sitting at the end of the page. */
		floating?: boolean;
		label?: string;
	} = $props();
</script>

<section
	class={[
		'rounded-t-[28px] bg-card px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgb(154_74_46/0.25)]',
		floating ? 'sheet-in fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[440px]' : 'mt-auto'
	]}
	aria-label={label ?? title}
>
	<div class="flex items-start justify-between gap-3">
		<div>
			{@render badge?.()}
			<h2 class="text-2xl">{title}</h2>
		</div>
		{#if price != null}
			<span
				class="flex items-center gap-1.5 font-heading text-2xl font-semibold"
				class:text-mocha={priceMuted}
			>
				<Glimmer size={24} muted={priceMuted} />
				{price}
			</span>
		{/if}
	</div>
	{#if description}<p class="mt-1 text-mocha">{description}</p>{/if}
	{@render details?.()}
	<div class="mt-5 flex flex-col items-center gap-2">
		{@render actions()}
	</div>
</section>

<style>
	.sheet-in {
		animation: sheet-in 0.28s cubic-bezier(0.22, 1, 0.36, 1);
	}
	@keyframes sheet-in {
		from {
			transform: translateY(100%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet-in {
			animation: none;
		}
	}
</style>

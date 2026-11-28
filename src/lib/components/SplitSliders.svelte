<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		formatShare,
		nearestStop,
		normalisePercents,
		rebalanceLocked,
		shareStops,
		type SplitRow
	} from '#lib/domain.js';
	import NgoLogo from './NgoLogo.svelte';

	/**
	 * "Share your 100%": a stacked bar plus one slider per row. Moving a slider adjusts the others so
	 * the `shares` (same order as `rows`) always add up to 100.
	 */
	let {
		rows,
		shares = $bindable(),
		title,
		actions
	}: {
		rows: SplitRow[];
		shares: number[];
		/** Replaces the row name (e.g. with an NGO picker). */
		title?: Snippet<[SplitRow, number]>;
		/** Extra controls at the end of the row header (e.g. a remove button). */
		actions?: Snippet<[SplitRow, number]>;
	} = $props();

	/**
	 * Rows the donor already moved (ids, least recently moved first): they keep their share and
	 * the untouched rows make up the difference (see `rebalanceLocked`).
	 */
	let moved: string[] = [];
	/** Clean values the sliders stop at (every 5 %, and 33 % / 67 % for three rows …). */
	const stops = $derived(shareStops(rows.length));
	/** The shares when the current drag started: dragging back restores the others. */
	let dragStart: { index: number; shares: number[]; locked: number[] } | null = null;
	function slide(index: number, value: number) {
		if (dragStart?.index !== index) {
			const id = rows[index].id;
			const ids = new Set(rows.map((r) => r.id));
			moved = moved.filter((m) => m !== id && ids.has(m));
			dragStart = {
				index,
				shares: [...shares],
				locked: moved.map((m) => rows.findIndex((r) => r.id === m))
			};
			moved.push(id);
		}
		shares = rebalanceLocked(dragStart.shares, index, value, dragStart.locked);
	}

	function splitEvenly() {
		dragStart = null;
		moved = [];
		shares = normalisePercents(rows.map(() => 0));
	}
</script>

{#if rows.length}
	<div class="mb-4 flex h-7 gap-0.5 overflow-hidden rounded-full bg-sand" aria-hidden="true">
		{#each rows as row, i (row.id)}
			<!-- flex-grow, not widths: the segments share the bar, so it is always exactly full -->
			<span
				class="segment h-full"
				class:-ml-0.5={!shares[i]}
				style:flex-grow={shares[i] ?? 0}
				style:background={row.color}
			></span>
		{/each}
	</div>
{/if}

<div class="flex flex-col gap-3">
	{#each rows as row, i (row.id)}
		<div class="card rounded-[18px] p-5">
			<div class="flex items-center gap-3">
				<NgoLogo name={row.name} logoUrl={row.logoUrl} color={row.color} size={40} />
				<!-- the dot sits right next to the name and ties the row to its segment in the bar above -->
				<span class="flex min-w-0 flex-1 items-center gap-1.5">
					<span class="h-2.5 w-2.5 shrink-0 rounded-full" style:background={row.color}></span>
					{#if title}
						<span class="min-w-0 flex-1">{@render title(row, i)}</span>
					{:else}
						<span class="min-w-0 flex-1 truncate font-heading text-lg font-semibold">
							{row.name}
						</span>
					{/if}
				</span>
				<span class="font-heading text-2xl font-semibold tabular-nums">
					{formatShare(shares[i] ?? 0)}
				</span>
				{@render actions?.(row, i)}
			</div>
			<!-- the slider moves between `stops`, so dragging and arrow keys land on clean values -->
			<input
				type="range"
				min="0"
				max={stops.length - 1}
				value={nearestStop(stops, shares[i] ?? 0)}
				disabled={rows.length < 2}
				oninput={(e) => slide(i, stops[Number(e.currentTarget.value)])}
				onchange={() => (dragStart = null)}
				class="mt-4 w-full accent-clay"
				aria-label="Share for {row.name}"
				aria-valuetext={formatShare(shares[i] ?? 0)}
			/>
		</div>
	{/each}
</div>

{#if rows.length > 1}
	<button
		type="button"
		class="mx-auto mt-5 block font-heading font-semibold text-clay-dark underline underline-offset-4"
		onclick={splitEvenly}
	>
		Split evenly
	</button>
{/if}

<style>
	.segment {
		flex-basis: 0;
		min-width: 0;
		transition: flex-grow 150ms ease-out;
	}
	@media (prefers-reduced-motion: reduce) {
		.segment {
			transition: none;
		}
	}
</style>

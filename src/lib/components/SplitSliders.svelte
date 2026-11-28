<script lang="ts">
	import type { Snippet } from 'svelte';
	import { normalisePercents, rebalance, type SplitRow } from '#lib/domain.js';
	import NgoLogo from './NgoLogo.svelte';

	/**
	 * "Share your 100%": a stacked bar plus one slider per row. Moving a slider adjusts the others so
	 * the integer `shares` (same order as `rows`) always add up to 100.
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

	function splitEvenly() {
		shares = normalisePercents(rows.map(() => 0));
	}
</script>

{#if rows.length}
	<div class="mb-4 flex h-7 gap-0.5 overflow-hidden rounded-full bg-sand" aria-hidden="true">
		{#each rows as row, i (row.id)}
			{#if shares[i] > 0}
				<span
					class="h-full transition-[width] duration-150"
					style:width="{shares[i]}%"
					style:background={row.color}
				></span>
			{/if}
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
				<span class="font-heading text-2xl font-semibold tabular-nums">{shares[i] ?? 0}%</span>
				{@render actions?.(row, i)}
			</div>
			<input
				type="range"
				min="0"
				max="100"
				value={shares[i] ?? 0}
				disabled={rows.length < 2}
				oninput={(e) => (shares = rebalance(shares, i, Number(e.currentTarget.value)))}
				class="mt-4 w-full accent-clay"
				aria-label="Share for {row.name}"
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

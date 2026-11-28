<script lang="ts">
	import NgoLogo from './NgoLogo.svelte';
	import ProgressBar from './ProgressBar.svelte';

	/**
	 * NGO loyalty box in item sheets: which NGO an exclusive item comes from and the giving time
	 * that unlocks it. With `months` it also shows the progress towards unlocking.
	 */
	let {
		ngoName,
		logoUrl,
		color,
		requiredMonths,
		months
	}: {
		ngoName: string;
		logoUrl?: string | null;
		color: string;
		requiredMonths: number;
		/** Months the user has given so far (omit for items the user already owns). */
		months?: number;
	} = $props();

	const monthsLabel = (n: number) => `${n} month${n === 1 ? '' : 's'}`;
	const unlocked = $derived(months === undefined || months >= requiredMonths);
</script>

<div class="mt-4 rounded-card bg-tile p-3">
	<div class="flex items-center gap-3">
		<NgoLogo name={ngoName} {logoUrl} {color} size={40} />
		<div class="min-w-0 flex-1">
			<p class="leading-tight font-bold">{ngoName} exclusive</p>
			<p class="text-sm text-mocha">
				{#if months === undefined}
					Unlocked by giving to {ngoName} for {monthsLabel(requiredMonths)}
				{:else if unlocked}
					Unlocked after {monthsLabel(months)} of giving to {ngoName}
				{:else}
					Unlocks after {monthsLabel(requiredMonths)} of giving, {monthsLabel(months)} so far
				{/if}
			</p>
		</div>
	</div>
	{#if months !== undefined}
		<div class="mt-2.5">
			<ProgressBar
				value={Math.min(1, months / requiredMonths)}
				{color}
				label="{monthsLabel(Math.min(months, requiredMonths))} of {monthsLabel(
					requiredMonths
				)} with {ngoName}"
			/>
		</div>
	{/if}
</div>

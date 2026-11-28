<script lang="ts">
	import { displayProgress } from '#lib/domain.js';

	let {
		value,
		color = 'var(--color-sage)',
		label
	}: {
		/** Real progress 0–1. The bar shows it through `displayProgress` (never empty, eases out). */
		value: number;
		color?: string;
		label?: string;
	} = $props();

	/** True value for assistive tech. */
	const pct = $derived(Math.round(Math.max(0, Math.min(1, value)) * 100));
	const shown = $derived(displayProgress(value) * 100);
</script>

<div
	class="h-3 w-full overflow-hidden rounded-full bg-sand"
	role="progressbar"
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={pct}
	aria-label={label}
>
	<div
		class="h-full rounded-full transition-[width] duration-500"
		style:width="{shown}%"
		style:background={color}
	></div>
</div>

<script lang="ts">
	let {
		value,
		color = 'var(--color-sage)',
		label
	}: { value: number; color?: string; label?: string } = $props();
	const pct = $derived(Math.round(Math.max(0, Math.min(1, value)) * 100));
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
		style:width="{pct}%"
		style:background={color}
	></div>
</div>

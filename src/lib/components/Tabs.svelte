<script lang="ts" generics="T extends string">
	/** Segmented control for switching between two or three views on one page. */
	let {
		tabs,
		value = $bindable(),
		label
	}: { tabs: { id: T; label: string }[]; value: T; label: string } = $props();
</script>

<div class="flex rounded-full bg-tile p-1" role="tablist" aria-label={label}>
	{#each tabs as t (t.id)}
		<button
			type="button"
			role="tab"
			aria-selected={value === t.id}
			class={[
				'flex-1 rounded-full px-4 py-2 font-heading font-semibold transition',
				value === t.id ? 'bg-card text-cocoa shadow-[0_2px_0_0_var(--color-line)]' : 'text-mocha'
			]}
			onclick={() => (value = t.id)}
		>
			{t.label}
		</button>
	{/each}
</div>

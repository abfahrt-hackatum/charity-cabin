<script lang="ts">
	/** NGO logo tile (falls back to the NGO's initials in its colour when there is no logo). */
	let {
		name,
		logoUrl,
		color,
		size = 56
	}: { name: string; logoUrl?: string | null; color: string; size?: number } = $props();

	const initials = $derived.by(() => {
		const words = name.replace(/^the\s+/i, '').split(/\s+/);
		return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
	});
</script>

{#if logoUrl}
	<span
		class="grid shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-line bg-white"
		style:width="{size}px"
		style:height="{size}px"
		style:padding="{Math.round(size * 0.1)}px"
	>
		<img src={logoUrl} alt="" class="h-full w-full object-contain" />
	</span>
{:else}
	<span
		class="grid shrink-0 place-items-center rounded-2xl font-heading font-semibold"
		style:width="{size}px"
		style:height="{size}px"
		style:font-size="{Math.round(size * 0.32)}px"
		style:background="{color}22"
		style:color
	>
		{initials}
	</span>
{/if}

<script lang="ts">
	import { cropStyle, type Box } from '#lib/cabin/canvas.js';

	let {
		layerUrl,
		thumbUrl,
		box,
		name,
		class: klass = ''
	}: {
		layerUrl: string;
		thumbUrl?: string | null;
		box: Box;
		name: string;
		class?: string;
	} = $props();
</script>

<div class="overflow-hidden rounded-xl bg-tile {klass}">
	{#if thumbUrl}
		<img src={thumbUrl} alt={name} class="h-full w-full object-contain p-2" />
	{:else}
		<div
			class="mx-auto aspect-square h-full max-w-full"
			role="img"
			aria-label={name}
			style={cropStyle(layerUrl, box)}
		></div>
	{/if}
</div>

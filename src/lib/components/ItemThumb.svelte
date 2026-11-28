<script lang="ts">
	/** Shop thumbnail: the dedicated thumbnail if there is one, else the item's level-1 sprite. */
	let {
		url,
		thumbUrl,
		name,
		class: klass = ''
	}: {
		url: string;
		thumbUrl?: string | null;
		name: string;
		class?: string;
	} = $props();
</script>

<div class="overflow-hidden rounded-xl bg-tile {klass}">
	<img
		src={thumbUrl || url}
		alt={name}
		class="h-full w-full object-contain p-3"
		draggable="false"
	/>
</div>

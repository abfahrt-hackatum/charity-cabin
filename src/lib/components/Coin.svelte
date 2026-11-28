<script lang="ts">
	let { size = 16 }: { size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" class="shrink-0">
	<circle cx="10" cy="10" r="8.5" fill="#F2B544" stroke="#D48A1C" stroke-width="2" />
	<circle cx="10" cy="10" r="4.5" fill="none" stroke="#D48A1C" stroke-width="1.5" opacity="0.6" />
</svg>

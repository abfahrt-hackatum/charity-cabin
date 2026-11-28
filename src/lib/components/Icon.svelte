<script lang="ts" module>
	export type { IconName } from './icons';
</script>

<script lang="ts">
	import { ICON_PATHS } from './icons';
	let {
		name,
		size = 20,
		stroke = 2,
		class: klass = ''
	}: { name: keyof typeof ICON_PATHS; size?: number; stroke?: number; class?: string } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={stroke}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class={klass}
>
	<path d={ICON_PATHS[name]} />
</svg>

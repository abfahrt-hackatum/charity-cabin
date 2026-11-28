<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons';

	type Props = {
		icon: IconName;
		children: Snippet;
	};
	/** Quiet one-line hint inside a sheet ("Spot: …", "Builds for 7 days", …). */
	let { icon, children }: Props = $props();
</script>

<p class="mt-4 flex items-center gap-2 rounded-xl bg-cream px-3 py-2.5 text-sm text-mocha">
	<Icon name={icon} size={18} class="shrink-0" />
	<span>{@render children()}</span>
</p>

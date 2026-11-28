<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let {
		title,
		back,
		backLabel = 'Back to your cabin',
		aside
	}: { title: string; back: string; backLabel?: string; aside?: Snippet } = $props();
</script>

<header class="flex items-center gap-3">
	<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass resolved hrefs -->
	<a
		href={back}
		class="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line bg-card shadow-[0_2px_0_0_var(--color-line)] transition active:translate-y-[2px] active:shadow-none"
		aria-label={backLabel}
	>
		<Icon name="back" size={22} />
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
	<h1 class="flex-1 text-3xl">{title}</h1>
	{@render aside?.()}
</header>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon, { type IconName } from './Icon.svelte';

	let {
		title,
		back,
		backLabel = 'Back to your cabin',
		action,
		aside
	}: {
		title: string;
		back: string;
		backLabel?: string;
		/** Optional round icon link on the right, styled like the back button. */
		action?: { href: string; label: string; icon: IconName };
		aside?: Snippet;
	} = $props();

	const round =
		'grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line bg-card shadow-[0_2px_0_0_var(--color-line)] transition active:translate-y-[2px] active:shadow-none';
</script>

<header class="flex items-center gap-3">
	<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass resolved hrefs -->
	<a href={back} class={round} aria-label={backLabel}>
		<Icon name="back" size={22} />
	</a>
	<h1 class="flex-1 text-3xl">{title}</h1>
	{@render aside?.()}
	{#if action}
		<a href={action.href} class={round} aria-label={action.label}>
			<Icon name={action.icon} size={22} />
		</a>
	{/if}
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
</header>

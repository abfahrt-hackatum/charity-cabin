<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="theme-color" content="#FFF7EC" />
	<title>Charity Cabin</title>
</svelte:head>

<div class="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col">
	{@render children()}
</div>

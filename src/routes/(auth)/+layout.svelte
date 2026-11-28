<script lang="ts">
	import type { LayoutProps } from './$types';
	let { children }: LayoutProps = $props();
</script>

<main class="flex flex-1 flex-col px-6 pt-14 pb-10">
	<div class="mb-8 flex items-center gap-3">
		<img src="/cabin/logo.svg" alt="" class="h-10 w-10" />
		<span class="font-heading text-2xl font-semibold">Charity Cabin</span>
	</div>
	{@render children()}
</main>

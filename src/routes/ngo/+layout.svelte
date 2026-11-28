<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const tabs: { href: string; label: string; icon: IconName }[] = [
		{ href: resolve('/ngo'), label: 'Overview', icon: 'users' },
		{ href: resolve('/ngo/posts'), label: 'Posts', icon: 'news' },
		{ href: resolve('/ngo/assets'), label: 'Rewards', icon: 'gift' }
	];
	const isActive = (href: string) =>
		href === '/ngo' ? page.url.pathname === '/ngo' : page.url.pathname.startsWith(href);
</script>

<header class="px-5 pt-6">
	<div class="flex items-center justify-between">
		<div class="flex items-center gap-2.5">
			<img src="/cabin/logo.svg" alt="" class="h-8 w-8" />
			<div>
				<p class="text-xs font-bold tracking-wider text-mocha uppercase">NGO studio</p>
				<p class="font-heading text-xl leading-tight font-semibold">{data.ngo.shortName}</p>
			</div>
		</div>
		<form method="POST" action="/logout">
			<button
				class="grid h-10 w-10 place-items-center rounded-full text-mocha hover:bg-tile"
				aria-label="Log out"
			>
				<Icon name="logout" />
			</button>
		</form>
	</div>
	<nav class="mt-4 grid grid-cols-3 gap-2" aria-label="NGO studio">
		{#each tabs as tab (tab.href)}
			<a
				href={tab.href}
				class={[
					'flex items-center justify-center gap-1.5 rounded-full border-2 py-2 text-sm font-bold',
					isActive(tab.href) ? 'border-cocoa bg-cocoa text-cream' : 'border-line bg-card'
				]}
				aria-current={isActive(tab.href) ? 'page' : undefined}
			>
				<Icon name={tab.icon} size={16} />{tab.label}
			</a>
		{/each}
	</nav>
</header>

<main class="flex flex-1 flex-col px-5 pt-5 pb-10">
	{@render children()}
</main>

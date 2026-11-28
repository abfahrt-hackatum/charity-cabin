<script lang="ts">
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const date = (d: Date) =>
		new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
</script>

<svelte:head><title>Posts · NGO studio</title></svelte:head>

<div class="flex items-center justify-between">
	<h1 class="text-2xl">Updates</h1>
	<Button href={resolve('/ngo/posts/new')} size="sm"><Icon name="plus" size={16} /> New</Button>
</div>
<p class="mt-1 text-sm text-mocha">
	Updates appear in the impact feed of everyone who supports {data.ngo.shortName}.
</p>

<ul class="mt-4 flex flex-col gap-3">
	{#each data.posts as post (post.id)}
		<li>
			<a
				href={resolve('/ngo/posts/[id]', { id: post.id })}
				class="flex gap-3 card p-3 hover:border-caramel"
			>
				{#if post.imageUrl}<img
						src={post.imageUrl}
						alt=""
						class="h-16 w-16 shrink-0 rounded-xl object-cover"
					/>{/if}
				<div class="min-w-0 flex-1">
					<p class="text-xs font-bold text-mocha">
						{date(post.createdAt)}{post.updatedAt ? ' · edited' : ''}
					</p>
					<p class="leading-snug font-bold">{post.title}</p>
					<p class="line-clamp-2 text-sm text-mocha">{post.body}</p>
				</div>
				<Icon name="edit" size={18} class="mt-1 shrink-0 text-mocha" />
			</a>
		</li>
	{:else}
		<li class="mt-6 text-center text-mocha">
			No updates yet. Tell your supporters what their monthly donations make possible.
		</li>
	{/each}
</ul>

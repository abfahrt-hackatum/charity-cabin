<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import PostForm from '#lib/components/ngo/PostForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head><title>New update · NGO studio</title></svelte:head>

<a
	href={resolve('/ngo/posts')}
	class="-ml-2 flex w-fit items-center gap-1 rounded-full px-2 py-1 font-bold"
>
	<Icon name="back" size={18} /> Updates
</a>
<h1 class="mt-2 mb-4 text-2xl">New update</h1>
<PostForm error={form?.error} />

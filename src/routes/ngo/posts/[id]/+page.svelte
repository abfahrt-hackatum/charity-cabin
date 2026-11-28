<script lang="ts">
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PostForm from '#lib/components/ngo/PostForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Edit update · NGO studio</title></svelte:head>

<a
	href={resolve('/ngo/posts')}
	class="-ml-2 flex w-fit items-center gap-1 rounded-full px-2 py-1 font-bold"
>
	<Icon name="back" size={18} /> Updates
</a>
<h1 class="mt-2 mb-4 text-2xl">Edit update</h1>
<PostForm post={data.post} error={form?.error} />

<form
	method="POST"
	action="?/delete"
	class="mt-4"
	onsubmit={(e) => {
		if (!confirm('Delete this update?')) e.preventDefault();
	}}
>
	<Button type="submit" variant="danger" block>
		<Icon name="trash" size={18} /> Delete update
	</Button>
</form>

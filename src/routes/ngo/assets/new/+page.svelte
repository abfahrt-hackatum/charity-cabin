<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import AssetForm from '#lib/components/ngo/AssetForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>New reward · NGO studio</title></svelte:head>

<a
	href={resolve('/ngo/assets')}
	class="-ml-2 flex w-fit items-center gap-1 rounded-full px-2 py-1 font-bold"
>
	<Icon name="back" size={18} /> Rewards
</a>
<h1 class="mt-2 mb-4 text-2xl">New reward</h1>
<AssetForm catalog={data.catalog} error={form?.error} />

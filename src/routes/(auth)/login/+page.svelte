<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Button from '#lib/components/Button.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let busy = $state(false);
</script>

<svelte:head><title>Log in · Charity Cabin</title></svelte:head>

<img src="/cabin/hero.webp" alt="" class="mx-auto -mt-2 mb-6 w-56" />
<h1 class="text-3xl">Welcome back</h1>
<p class="mt-1 mb-6 text-mocha">Your cabin missed you.</p>

<form
	method="POST"
	action="?{page.url.searchParams}"
	class="flex flex-col gap-4"
	use:enhance={() => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	}}
>
	<label class="flex flex-col gap-1.5 font-bold">
		Email
		<input name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
	</label>
	<label class="flex flex-col gap-1.5 font-bold">
		Password
		<input name="password" type="password" autocomplete="current-password" required />
	</label>
	{#if form?.error}<p class="font-bold text-clay" role="alert">{form.error}</p>{/if}
	<Button type="submit" block disabled={busy} class="mt-2">Log in</Button>
</form>

<p class="mt-8 text-center text-mocha">
	New here? <a
		href={resolve('/(auth)/register')}
		class="font-bold text-clay underline-offset-4 hover:underline"
	>
		Build your cabin
	</a>
</p>
<p class="mt-6 rounded-card bg-tile px-4 py-3 text-sm text-mocha">
	<span class="font-bold text-cocoa">Demo:</span> demo@charitycabin.app or
	wwf@demo.charitycabin.app, password <code class="font-bold">cabin-demo</code>
</p>

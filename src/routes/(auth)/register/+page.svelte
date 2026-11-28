<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let busy = $state(false);
</script>

<svelte:head><title>Create your cabin · Charity Cabin</title></svelte:head>

<img src="/cabin/hero.webp" alt="" class="mx-auto -mt-2 mb-6 w-56" />
<h1 class="text-3xl">Build your cabin</h1>
<p class="mt-1 mb-6 text-mocha">
	Give a little every month, collect glimmers every day and make your cabin cozy.
</p>

<form
	method="POST"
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
		Your name
		<input name="name" autocomplete="given-name" required maxlength="40" value={form?.name ?? ''} />
	</label>
	<label class="flex flex-col gap-1.5 font-bold">
		Email
		<input name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
	</label>
	<label class="flex flex-col gap-1.5 font-bold">
		Password
		<input name="password" type="password" autocomplete="new-password" minlength="8" required />
	</label>
	{#if form?.error}<p class="font-bold text-clay" role="alert">{form.error}</p>{/if}
	<Button type="submit" block disabled={busy} class="mt-2">Continue</Button>
</form>

<p class="mt-8 text-center text-mocha">
	Already have a cabin? <a
		href={resolve('/(auth)/login')}
		class="font-bold text-clay underline-offset-4 hover:underline"
	>
		Log in
	</a>
</p>

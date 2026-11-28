<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';

	let {
		post,
		error
	}: {
		post?: { title: string; body: string; imageUrl: string | null };
		error?: string;
	} = $props();
	let busy = $state(false);
</script>

<form
	method="POST"
	action="?/save"
	enctype="multipart/form-data"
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
		Title
		<input name="title" required maxlength="120" value={post?.title ?? ''} />
	</label>
	<label class="flex flex-col gap-1.5 font-bold">
		Update
		<textarea
			name="body"
			required
			maxlength="4000"
			rows="8"
			placeholder="What did monthly supporters make possible?">{post?.body ?? ''}</textarea
		>
	</label>
	<div class="flex flex-col gap-1.5">
		<span class="font-bold">
			Image <span class="font-normal text-mocha">(optional, PNG/JPG/WebP, max 4 MB)</span>
		</span>
		{#if post?.imageUrl}
			<img src={post.imageUrl} alt="" class="aspect-[16/9] w-full rounded-card object-cover" />
			<label class="flex items-center gap-2 text-sm">
				<input type="checkbox" name="removeImage" class="rounded" /> Remove image
			</label>
		{/if}
		<input
			type="file"
			name="image"
			accept="image/png,image/jpeg,image/webp"
			class="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-tile file:px-4 file:py-2 file:font-bold"
		/>
	</div>
	{#if error}<p class="font-bold text-clay" role="alert">{error}</p>{/if}
	<Button type="submit" block disabled={busy}>{post ? 'Save changes' : 'Publish update'}</Button>
</form>

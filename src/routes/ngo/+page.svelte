<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const euro = (cents: number) =>
		new Intl.NumberFormat('en-IE', {
			style: 'currency',
			currency: 'EUR',
			maximumFractionDigits: 0
		}).format(cents / 100);
	const maxBucket = $derived(Math.max(1, ...data.buckets.map((b) => b.n)));
</script>

<svelte:head><title>{data.ngo.shortName} · NGO studio</title></svelte:head>

<section class="grid grid-cols-2 gap-3">
	<div class="card p-4">
		<p class="text-sm font-bold text-mocha">Received via Charity Cabin</p>
		<p class="mt-1 font-heading text-3xl font-semibold">{euro(data.stats.totalCents)}</p>
	</div>
	<div class="card p-4">
		<p class="text-sm font-bold text-mocha">Monthly supporters</p>
		<p class="mt-1 font-heading text-3xl font-semibold">{data.stats.activeSupporters}</p>
	</div>
</section>

<section class="mt-4 card p-4">
	<h2 class="text-xl">How long supporters stay</h2>
	<p class="text-sm text-mocha">
		Supporters by number of monthly donations to {data.ngo.shortName}.
	</p>
	<ul class="mt-4 flex flex-col gap-2.5">
		{#each data.buckets as b (b.label)}
			<li class="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3 text-sm">
				<span class="font-bold text-mocha">{b.label}</span>
				<span class="h-3 overflow-hidden rounded-full bg-sand">
					<span
						class="block h-full rounded-full"
						style:width="{(b.n / maxBucket) * 100}%"
						style:background={data.ngo.color}
					></span>
				</span>
				<span class="text-right font-bold tabular-nums">{b.n}</span>
			</li>
		{/each}
	</ul>
</section>

<section class="mt-4 card p-4">
	<h2 class="text-xl">Impact unit</h2>
	<p class="text-sm text-mocha">
		Donors see their donation in your unit, e.g. “≈ 12 school meals”. Use a figure you publish
		yourself and link to it.
	</p>
	<form
		method="POST"
		action="?/impact"
		class="mt-3 flex flex-col gap-3"
		use:enhance={() =>
			async ({ update }) =>
				update({ reset: false })}
	>
		<label class="flex flex-col gap-1.5 font-bold">
			One unit costs (€)
			<input
				name="euros"
				inputmode="decimal"
				placeholder="e.g. 0.70"
				value={data.ngo.impactCents ? data.ngo.impactCents / 100 : ''}
			/>
		</label>
		<div class="grid grid-cols-2 gap-3">
			<label class="flex flex-col gap-1.5 font-bold">
				One unit
				<input
					name="one"
					maxlength="80"
					placeholder="school meal"
					value={data.ngo.impactUnitOne ?? ''}
				/>
			</label>
			<label class="flex flex-col gap-1.5 font-bold">
				Plural
				<input
					name="many"
					maxlength="80"
					placeholder="school meals"
					value={data.ngo.impactUnit ?? ''}
				/>
			</label>
		</div>
		<label class="flex flex-col gap-1.5 font-bold">
			Source link
			<input name="source" type="url" placeholder="https://…" value={data.ngo.impactSource ?? ''} />
		</label>
		{#if form?.impactError}<p class="font-bold text-clay" role="alert">{form.impactError}</p>{/if}
		{#if form?.impactSaved}<p class="font-bold text-sage" role="status">Saved.</p>{/if}
		<Button type="submit" variant="secondary">Save impact unit</Button>
	</form>
</section>

<section class="mt-4 grid grid-cols-2 gap-3">
	<a href={resolve('/ngo/posts')} class="flex flex-col gap-1 card p-4 hover:border-caramel">
		<Icon name="news" class="text-clay" />
		<span class="font-heading text-lg font-semibold">{data.stats.posts} posts</span>
		<span class="text-sm text-mocha">Share your impact</span>
	</a>
	<a href={resolve('/ngo/assets')} class="flex flex-col gap-1 card p-4 hover:border-caramel">
		<Icon name="gift" class="text-clay" />
		<span class="font-heading text-lg font-semibold">{data.stats.rewards} rewards</span>
		<span class="text-sm text-mocha">Loyalty items for your supporters</span>
	</a>
</section>

<div class="mt-6">
	<Button href={resolve('/ngo/posts/new')} block>
		<Icon name="plus" size={18} /> Write an update
	</Button>
</div>

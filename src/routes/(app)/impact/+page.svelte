<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const euro = (cents: number) =>
		new Intl.NumberFormat('en-IE', {
			style: 'currency',
			currency: 'EUR',
			maximumFractionDigits: cents % 100 ? 2 : 0
		}).format(cents / 100);
	const date = (d: Date) =>
		new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(d);
	const maxCents = $derived(Math.max(1, ...data.ngos.map((n) => n.cents)));
	const months = $derived(data.clock?.currentMonth ?? 0);
</script>

<svelte:head><title>Your impact · Charity Cabin</title></svelte:head>

<main class="min-h-dvh px-5 pt-6 pb-10">
	<PageHeader title="Your impact" back={resolve('/(app)/room')} />

	<section class="mt-4 grid grid-cols-2 gap-3">
		<div class="card p-4">
			<p class="text-sm font-bold text-mocha">Donated so far</p>
			<p class="mt-1 font-heading text-3xl font-semibold">{euro(data.totalCents)}</p>
		</div>
		<div class="card p-4">
			<p class="text-sm font-bold text-mocha">Months of giving</p>
			<p class="mt-1 font-heading text-3xl font-semibold">{months}</p>
		</div>
	</section>

	<section class="mt-6">
		<h2 class="text-xl">Where it goes</h2>
		<ul class="mt-3 flex flex-col gap-3">
			{#each data.ngos as ngo (ngo.id)}
				<li class="card p-4">
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<p class="font-heading text-lg leading-tight font-semibold">{ngo.shortName}</p>
							<p class="text-sm text-mocha">
								{ngo.months} month{ngo.months === 1 ? '' : 's'} together{ngo.percent
									? ` · ${ngo.percent}% of your gift`
									: ' · paused'}
							</p>
						</div>
						<p class="font-heading text-lg font-semibold tabular-nums">{euro(ngo.cents)}</p>
					</div>
					<div class="mt-2.5 h-2.5 overflow-hidden rounded-full bg-sand">
						<div
							class="h-full rounded-full"
							style:width="{(ngo.cents / maxCents) * 100}%"
							style:background={ngo.color}
						></div>
					</div>

					{#each ngo.milestones as m (m.id)}
						<div class="mt-3 rounded-xl bg-cream p-3">
							<div class="mb-1.5 flex items-center justify-between gap-2 text-sm">
								<span class="flex items-center gap-1.5 font-bold">
									<Icon
										name={m.unlocked ? 'sparkle' : 'lock'}
										size={16}
										class={m.unlocked ? 'text-mustard' : 'text-mocha'}
									/>
									{m.name}
								</span>
								{#if m.unlocked}
									<a href={resolve('/(app)/shop/[id]', { id: m.id })} class="font-bold text-clay">
										Unlocked · view
									</a>
								{:else}
									<span class="text-mocha">
										{m.remaining} month{m.remaining === 1 ? '' : 's'} to go
									</span>
								{/if}
							</div>
							<ProgressBar
								value={m.ratio}
								color={ngo.color}
								label="{m.name}: {Math.min(ngo.months, m.required)} of {m.required} months"
							/>
						</div>
					{/each}
				</li>
			{/each}
		</ul>
	</section>

	<section class="mt-8">
		<h2 class="flex items-center gap-2 text-xl">
			<Icon name="news" /> News from your organisations
		</h2>
		{#if data.news.length === 0}
			<p class="mt-3 text-mocha">No updates yet.</p>
		{/if}
		<ul class="mt-3 flex flex-col gap-3">
			{#each data.news as post (post.id)}
				<li class="overflow-hidden card">
					{#if post.imageUrl}<img
							src={post.imageUrl}
							alt=""
							class="aspect-[16/9] w-full object-cover"
						/>{/if}
					<div class="p-4">
						<p class="flex items-center gap-2 text-xs font-bold text-mocha">
							<span class="h-2.5 w-2.5 rounded-full" style:background={post.ngoColor}></span>
							{post.ngoName} · {date(post.createdAt)}
						</p>
						<h3 class="mt-1.5 text-lg leading-snug">{post.title}</h3>
						<p class="mt-1 text-sm whitespace-pre-line text-mocha">{post.body}</p>
					</div>
				</li>
			{/each}
		</ul>
	</section>
</main>

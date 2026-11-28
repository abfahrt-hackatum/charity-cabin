<script lang="ts">
	import { resolve } from '$app/paths';
	import CumulativeChart from '#lib/components/CumulativeChart.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import NgoLogo from '#lib/components/NgoLogo.svelte';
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
	const num = (n: number) => new Intl.NumberFormat('en-GB').format(n);
	const day = (d: Date) =>
		new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(d);
	const monthLabel = (d: Date) => new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(d);
	const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
	const unitLabel = (n: number, unit: { one: string; many: string }) =>
		n === 1 ? unit.one : unit.many;

	// cumulative giving per NGO: point 0 is the start (0 €), point i is after month i's gift
	const chart = $derived.by(() => {
		const meta = new Map([...data.current, ...data.past].map((n) => [n.id, n]));
		const ids = [...new Set(data.history.flatMap((h) => h.parts.map((p) => p.ngoId)))];
		const series = ids
			.map((id) => {
				let sum = 0;
				const values = [0];
				for (const h of data.history) {
					sum += h.parts.find((p) => p.ngoId === id)?.cents ?? 0;
					values.push(sum);
				}
				const n = meta.get(id);
				return { id, name: n?.shortName ?? id, color: n?.color ?? '#8a6550', values };
			})
			.sort((a, b) => b.values[b.values.length - 1] - a.values[a.values.length - 1]);
		const total = (series[0]?.values ?? []).map((_, i) =>
			series.reduce((s, x) => s + x.values[i], 0)
		);
		return {
			series,
			total: { name: 'All together', values: total },
			labels: ['Start', ...data.history.map((h) => monthLabel(h.date))]
		};
	});
	const euroShort = (cents: number) =>
		new Intl.NumberFormat('en-IE', {
			style: 'currency',
			currency: 'EUR',
			notation: cents >= 100_000 ? 'compact' : 'standard',
			maximumFractionDigits: 0
		}).format(cents / 100);

	// news
	let filter = $state<string>('all');
	const visibleNews = $derived(
		filter === 'all' ? data.news : data.news.filter((p) => p.ngoId === filter)
	);
	const newCount = $derived(data.news.filter((p) => p.isNew).length);
	const newByNgo = $derived(
		data.news.reduce(
			(m, p) => (p.isNew ? m.set(p.ngoId, (m.get(p.ngoId) ?? 0) + 1) : m),
			new Map<string, number>()
		)
	);
</script>

<svelte:head><title>Your impact · Charity Cabin</title></svelte:head>

<main class="min-h-dvh px-5 pt-6 pb-10">
	<PageHeader
		title="Your impact"
		back={resolve('/(app)/room')}
		action={{ href: resolve('/(app)/share'), label: 'Share your impact', icon: 'share' }}
	/>

	<!-- 1 · hero -->
	<section class="mt-4 card p-5">
		<p class="text-sm font-bold text-mocha">
			{data.monthsGiving ? `Supporter for ${plural(data.monthsGiving, 'month')}` : 'Welcome!'}
		</p>
		<p class="mt-1 font-heading text-4xl font-semibold">{euro(data.totalCents)} given</p>
		{#if !data.monthsGiving}
			<p class="mt-2 text-sm text-mocha">Your first gift will show up here.</p>
		{/if}
		{#if data.history.length}
			<div class="mt-3">
				<h2 class="mb-2 text-sm font-bold">Total given per organisation</h2>
				<CumulativeChart
					series={chart.series}
					total={chart.total}
					labels={chart.labels}
					format={euroShort}
					label="Total given per organisation over time"
				/>
			</div>
		{/if}
	</section>

	<!-- 3 · where the money goes now -->
	{#if data.split.length}
		<section class="mt-6">
			<h2 class="text-xl">Your monthly gift</h2>
			<div class="mt-3 card p-4">
				<div class="flex items-baseline justify-between gap-3">
					<p class="font-heading text-2xl font-semibold">
						{euro(data.monthlyAmount * 100)}<span class="text-base text-mocha"> / month</span>
					</p>
					{#if data.nextGiftInDays}
						<p class="flex items-center gap-1 text-sm text-mocha">
							<Icon name="calendar" size={16} />
							next in {plural(data.nextGiftInDays, 'day')}
						</p>
					{/if}
				</div>
				<div class="mt-3 flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
					{#each data.split as s (s.id)}
						<span
							class="h-full first:rounded-l-full last:rounded-r-full"
							style:flex-grow={s.cents}
							style:background={s.color}
							title="{s.shortName}: {euro(s.cents)}"
						></span>
					{/each}
				</div>
				<ul class="mt-3 flex flex-col gap-1.5 text-sm">
					{#each data.split as s (s.id)}
						<li class="flex items-center gap-2">
							<span class="h-3 w-3 shrink-0 rounded-full" style:background={s.color}></span>
							<span class="flex-1 font-bold">{s.shortName}</span>
							<span class="text-mocha tabular-nums">
								{euro(s.cents)} · {Math.round((s.cents / (data.monthlyAmount * 100)) * 100)}%
							</span>
						</li>
					{/each}
				</ul>
				<a
					href={resolve('/(app)/settings')}
					class="mt-3 inline-flex items-center gap-1 text-sm font-bold text-clay"
				>
					Change amount or split <Icon name="next" size={14} />
				</a>
			</div>
		</section>
	{/if}

	<!-- 1 + 2 · impact per NGO, mine and the community's -->
	{#snippet impactCard(ngo: (typeof data.current)[number], past: boolean)}
		{@const others = ngo.community.supporters - (past ? 0 : 1)}
		{@const team = ngo.community.impact?.count ?? 0}
		{@const mine = ngo.impact?.count ?? 0}
		<li class={['card p-4', { 'opacity-80': past }]}>
			<div class="flex items-center gap-3">
				<NgoLogo name={ngo.shortName} logoUrl={ngo.logoUrl} color={ngo.color} size={40} />
				<div class="min-w-0 flex-1">
					<p class="font-heading text-lg leading-tight font-semibold">{ngo.shortName}</p>
					<p class="text-sm text-mocha">
						{plural(ngo.months, 'month')}{past ? ' · paused' : ` · ${ngo.percent}% of your gift`}
					</p>
				</div>
				<p class="font-heading text-lg font-semibold tabular-nums">{euro(ngo.cents)}</p>
			</div>

			{#if ngo.unit && ngo.impact}
				<div class="mt-4">
					{#if mine > 0}
						<p class="font-heading text-2xl leading-tight font-semibold">
							≈ {num(mine)} <span class="text-lg">{unitLabel(mine, ngo.unit)}</span>
						</p>
						<p class="text-sm text-mocha">funded by you</p>
					{:else if team > 0 && others > 0}
						<!-- not alone yet, but the community did: lead with the shared result -->
						<p class="font-heading text-2xl leading-tight font-semibold">
							≈ {num(team)} <span class="text-lg">{unitLabel(team, ngo.unit)}</span>
						</p>
						<p class="text-sm text-mocha">
							funded together by you and {plural(others, 'other supporter')}
						</p>
					{:else}
						<p class="font-heading text-lg leading-tight font-semibold">
							Your first {ngo.unit.one} is on its way
						</p>
					{/if}
					{#if !past}
						<div class="mt-3">
							<ProgressBar
								value={ngo.impact.progress}
								color={ngo.color}
								label="Your next {ngo.unit.one}"
							/>
						</div>
					{/if}
					<p class="mt-1.5 flex justify-between gap-3 text-xs text-mocha">
						<span>
							{#if !past}Your {mine > 0 ? 'next' : 'first'}
								{ngo.unit.one}: {Math.round(ngo.impact.progress * 100)}% funded{/if}
						</span>
						{#if ngo.unit.source}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- external link -->
							<a href={ngo.unit.source} target="_blank" rel="noopener" class="underline">
								source
							</a>
						{/if}
					</p>
				</div>
			{:else if ngo.months > 0}
				<p class="mt-3 text-sm text-mocha">
					{plural(ngo.months, 'month')} of steady, plannable income{#if ngo.community.cents > ngo.cents}
						· {euro(ngo.community.cents)} from all supporters{/if}
				</p>
			{/if}
		</li>
	{/snippet}

	{#if data.current.length}
		<section class="mt-6">
			<h2 class="text-xl">What your gift does</h2>
			<ul class="mt-3 flex flex-col gap-3">
				{#each data.current as ngo (ngo.id)}
					{@render impactCard(ngo, false)}
				{/each}
			</ul>
			<p class="mt-2 px-1 text-xs text-mocha">
				≈ values are estimates based on figures each organisation publishes.
			</p>
		</section>
	{/if}

	{#if data.past.length}
		<section class="mt-8">
			<h2 class="text-xl">Previously supported</h2>
			<ul class="mt-3 flex flex-col gap-3">
				{#each data.past as ngo (ngo.id)}
					{@render impactCard(ngo, true)}
				{/each}
			</ul>
		</section>
	{/if}

	<!-- 4 · news -->
	<section class="mt-8">
		<h2 class="flex items-center gap-2 text-xl">
			<Icon name="news" /> News from your organisations
			{#if newCount}
				<span class="rounded-full bg-clay px-2 py-0.5 text-xs font-bold text-white">
					{newCount} new
				</span>
			{/if}
		</h2>
		{#if data.newsNgos.length > 1}
			<div class="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filter">
				<button
					type="button"
					class={['chip', { 'chip-on': filter === 'all' }]}
					aria-pressed={filter === 'all'}
					onclick={() => (filter = 'all')}
				>
					All
					{#if newCount}<span class="unread">{newCount}</span>{/if}
				</button>
				{#each data.newsNgos as n (n.id)}
					<button
						type="button"
						class={['chip', { 'chip-on': filter === n.id }]}
						aria-pressed={filter === n.id}
						onclick={() => (filter = n.id)}
					>
						<span class="h-2.5 w-2.5 rounded-full" style:background={n.color}></span>
						{n.shortName}
						{#if newByNgo.get(n.id)}<span class="unread">{newByNgo.get(n.id)}</span>{/if}
					</button>
				{/each}
			</div>
		{/if}
		{#if visibleNews.length === 0}
			<p class="mt-3 text-mocha">No updates yet.</p>
		{/if}
		<ul class="mt-3 flex flex-col gap-3">
			{#each visibleNews as post (post.id)}
				<li class={['overflow-hidden card', { 'ring-2 ring-mustard': post.isNew }]}>
					{#if post.imageUrl}<img
							src={post.imageUrl}
							alt=""
							class="aspect-[16/9] w-full object-cover"
						/>{/if}
					<div class="p-4">
						<p class="flex items-center gap-2 text-xs font-bold text-mocha">
							<NgoLogo name={post.ngoName} logoUrl={post.ngoLogo} color={post.ngoColor} size={22} />
							{post.ngoName} · {day(post.createdAt)}
							{#if post.isNew}
								<span class="ml-auto rounded-full bg-mustard px-2 py-0.5 text-[10px] text-cocoa">
									NEW
								</span>
							{/if}
						</p>
						<h3 class="mt-1.5 text-lg leading-snug">{post.title}</h3>
						<p class="mt-1 text-sm whitespace-pre-line text-mocha">{post.body}</p>
					</div>
				</li>
			{/each}
		</ul>
	</section>
</main>

<style>
	.chip {
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.375rem;
		border: 2px solid var(--color-line);
		border-radius: 9999px;
		background: var(--color-card);
		padding: 0.375rem 0.875rem;
		font-size: 0.875rem;
		font-weight: 700;
		color: var(--color-cocoa);
	}
	.unread {
		display: grid;
		place-items: center;
		min-width: 1.25rem;
		height: 1.25rem;
		border-radius: 9999px;
		background: var(--color-clay);
		padding: 0 0.3rem;
		font-size: 0.6875rem;
		color: white;
	}
	.chip-on {
		border-color: var(--color-cocoa);
		background: var(--color-cocoa);
		color: var(--color-cream);
	}
</style>

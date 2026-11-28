<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import Coin from '#lib/components/Coin.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import { normalisePercents, tokensPerDay } from '#lib/domain.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let step = $state(0);
	let chosenCategories = $state<string[]>([]);
	let amount = $state(20);
	let customAmount = $state('');
	let busy = $state(false);
	/** Selected NGO ids with slider weights. */
	let picks = $state<{ id: string; weight: number }[]>([]);

	const PRESETS = [5, 10, 20, 50];

	function suggest(categories: string[]) {
		const pool = categories.length ? categories : data.categories.map((c) => c.id);
		const byCat = pool.map((c) => data.ngos.filter((n) => n.categoryId === c));
		const out: string[] = [];
		for (let round = 0; out.length < 4 && round < 4; round++)
			for (const list of byCat) if (list[round] && out.length < 4) out.push(list[round].id);
		for (const n of data.ngos) if (out.length < 4 && !out.includes(n.id)) out.push(n.id);
		return out;
	}

	function toggleCategory(id: string) {
		chosenCategories = chosenCategories.includes(id)
			? chosenCategories.filter((c) => c !== id)
			: [...chosenCategories, id];
	}

	function goToNgos() {
		picks = suggest(chosenCategories).map((id) => ({ id, weight: 50 }));
		step = 1;
	}

	function swap(index: number, id: string) {
		picks[index] = { id, weight: picks[index].weight };
	}

	const percents = $derived(normalisePercents(picks.map((p) => p.weight)));
	const ngoById = $derived(new Map(data.ngos.map((n) => [n.id, n])));
	const monthly = $derived(
		customAmount ? Math.max(0, Math.round(Number(customAmount)) || 0) : amount
	);
	const steps = ['Causes', 'Organisations', 'Monthly gift'];
</script>

<svelte:head><title>Set up your cabin · Charity Cabin</title></svelte:head>

<main class="flex flex-1 flex-col px-6 pt-8 pb-8">
	<div class="mb-6 flex items-center justify-between">
		{#if step > 0}
			<button
				type="button"
				class="-ml-2 flex items-center gap-1 rounded-full px-2 py-1 font-bold text-mocha"
				onclick={() => step--}
			>
				<Icon name="back" size={18} /> Back
			</button>
		{:else}
			<span></span>
		{/if}
		<ol class="flex gap-2" aria-label="Progress">
			{#each steps as label, i (label)}
				<li
					class={[
						'h-2.5 rounded-full transition-all',
						i === step ? 'w-7 bg-clay' : 'w-2.5 bg-caramel/50'
					]}
					aria-current={i === step ? 'step' : undefined}
				>
					<span class="sr-only">{label}</span>
				</li>
			{/each}
		</ol>
	</div>

	{#if step === 0}
		<h1 class="text-3xl">Hi {data.name}! What do you care about?</h1>
		<p class="mt-2 mb-6 text-mocha">
			Pick one or more causes. We’ll suggest organisations for you.
		</p>
		<div class="flex flex-col gap-3">
			{#each data.categories as c (c.id)}
				{@const on = chosenCategories.includes(c.id)}
				<button
					type="button"
					class={[
						'flex items-center gap-4 card p-4 text-left transition',
						on && 'border-clay! bg-[#FBE7DD]'
					]}
					aria-pressed={on}
					onclick={() => toggleCategory(c.id)}
				>
					<span
						class={[
							'grid h-11 w-11 shrink-0 place-items-center rounded-full',
							on ? 'bg-clay text-white' : 'bg-tile text-mocha'
						]}
					>
						<Icon name={c.icon as IconName} size={22} />
					</span>
					<span class="flex-1">
						<span class="block font-heading text-lg font-semibold">{c.name}</span>
						<span class="block text-sm text-mocha">{c.description}</span>
					</span>
					{#if on}<Icon name="check" class="text-clay" />{/if}
				</button>
			{/each}
		</div>
		<div class="mt-auto pt-8">
			<Button block onclick={goToNgos} disabled={!chosenCategories.length}>Continue</Button>
		</div>
	{:else if step === 1}
		<h1 class="text-3xl">Your four organisations</h1>
		<p class="mt-2 mb-6 text-mocha">Slide to decide how your monthly gift is shared.</p>
		<div class="flex flex-col gap-3">
			{#each picks as pick, i (i)}
				{@const ngo = ngoById.get(pick.id)}
				{#if ngo}
					<div class="card p-4">
						<div class="flex items-start gap-3">
							<span class="mt-1 h-3.5 w-3.5 shrink-0 rounded-full" style:background={ngo.color}
							></span>
							<div class="min-w-0 flex-1">
								<p class="font-heading text-lg leading-tight font-semibold">{ngo.shortName}</p>
								<p class="text-sm text-mocha">{ngo.tagline}</p>
							</div>
							<span class="font-heading text-xl font-semibold tabular-nums">{percents[i]}%</span>
						</div>
						<input
							type="range"
							min="0"
							max="100"
							bind:value={pick.weight}
							class="mt-3 w-full accent-clay"
							aria-label="Share for {ngo.shortName}"
						/>
						<label class="mt-1 flex items-center gap-2 text-sm text-mocha">
							<span>Swap for</span>
							<select
								class="flex-1 py-1 text-sm"
								value={pick.id}
								onchange={(e) => swap(i, e.currentTarget.value)}
							>
								{#each data.ngos.filter((n) => n.id === pick.id || !picks.some((p) => p.id === n.id)) as n (n.id)}
									<option value={n.id}>{n.shortName}</option>
								{/each}
							</select>
						</label>
					</div>
				{/if}
			{/each}
		</div>
		<div class="mt-auto pt-8">
			<Button block onclick={() => (step = 2)} disabled={percents.every((p) => p === 0)}>
				Continue
			</Button>
		</div>
	{:else}
		<h1 class="text-3xl">Your monthly gift</h1>
		<p class="mt-2 mb-6 text-mocha">
			Every euro becomes one token, dripped into your cabin day by day.
		</p>
		<div class="grid grid-cols-2 gap-3">
			{#each PRESETS as p (p)}
				<button
					type="button"
					class={[
						'card py-5 font-heading text-2xl font-semibold transition',
						!customAmount && amount === p && 'border-clay! bg-[#FBE7DD]'
					]}
					aria-pressed={!customAmount && amount === p}
					onclick={() => {
						amount = p;
						customAmount = '';
					}}
				>
					{p} €
				</button>
			{/each}
		</div>
		<label class="mt-4 flex flex-col gap-1.5 font-bold">
			Or choose your own amount
			<input
				type="number"
				min="1"
				max="1000"
				inputmode="numeric"
				placeholder="e.g. 15"
				bind:value={customAmount}
			/>
		</label>

		<div class="mt-6 flex flex-col gap-2 card p-4">
			{#each picks as pick, i (pick.id)}
				{#if percents[i] > 0}
					<div class="flex items-center justify-between text-sm">
						<span class="flex items-center gap-2">
							<span class="h-2.5 w-2.5 rounded-full" style:background={ngoById.get(pick.id)?.color}
							></span>
							{ngoById.get(pick.id)?.shortName}
						</span>
						<span class="font-bold tabular-nums">
							{((monthly * percents[i]) / 100).toFixed(2)} €
						</span>
					</div>
				{/if}
			{/each}
			<div
				class="mt-1 flex items-center gap-2 border-t-2 border-dashed border-line pt-3 text-sm text-mocha"
			>
				<Coin />
				<span>{monthly} tokens a month · about {tokensPerDay(monthly).toFixed(1)} per day</span>
			</div>
		</div>

		{#if form?.error}<p class="mt-4 font-bold text-clay" role="alert">{form.error}</p>{/if}

		<form
			method="POST"
			class="mt-auto pt-8"
			use:enhance={() => {
				busy = true;
				return async ({ update }) => {
					await update();
					busy = false;
				};
			}}
		>
			{#each picks as pick, i (pick.id)}
				<input type="hidden" name="ngo" value={pick.id} />
				<input type="hidden" name="weight" value={percents[i]} />
			{/each}
			<input type="hidden" name="amount" value={monthly} />
			<Button type="submit" block disabled={busy || monthly < 1 || monthly > 1000}>
				Start giving {monthly} € a month
			</Button>
			<p class="mt-3 text-center text-xs text-mocha">Demo only: no real payment is made.</p>
		</form>
	{/if}
</main>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { normalisePercents } from '#lib/domain.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// editable copy of the saved giving settings
	let amount = $state(0);
	let picks = $state<{ id: string; weight: number }[]>([]);
	$effect.pre(() => {
		amount = data.user.monthlyAmount;
		picks = data.allocations.map((a) => ({ id: a.ngoId, weight: a.percent }));
	});
	let busy = $state(false);

	const percents = $derived(normalisePercents(picks.map((p) => p.weight)));
	const ngoById = $derived(new Map(data.ngos.map((n) => [n.id, n])));
	const available = (current?: string) =>
		data.ngos.filter((n) => n.id === current || !picks.some((p) => p.id === n.id));

	function add() {
		const next = available()[0];
		if (next) picks.push({ id: next.id, weight: 25 });
	}
	const submit = () => {
		busy = true;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = false;
		};
	};
</script>

<svelte:head><title>Settings · Charity Cabin</title></svelte:head>

<main class="min-h-dvh px-5 pt-6 pb-10">
	<PageHeader title="Settings" back={resolve('/(app)/room')} />
	<p class="mt-1 text-sm text-mocha">Signed in as {data.user.name} · {data.email}</p>

	<form method="POST" action="?/giving" use:enhance={submit} class="mt-5 card p-4">
		<h2 class="text-xl">Monthly gift</h2>
		<p class="text-sm text-mocha">Changes apply from your next donation month.</p>
		<label class="mt-3 flex items-center gap-3 font-bold">
			<input
				name="amount"
				type="number"
				min="1"
				max="1000"
				required
				bind:value={amount}
				class="w-28"
			/>
			€ per month
		</label>

		<div class="mt-4 flex flex-col gap-4">
			{#each picks as pick, i (i)}
				<div>
					<div class="flex items-center gap-2">
						<span
							class="h-3 w-3 shrink-0 rounded-full"
							style:background={ngoById.get(pick.id)?.color}
						></span>
						<select
							name="ngo"
							bind:value={pick.id}
							class="flex-1 py-1.5 text-sm font-bold"
							aria-label="Organisation {i + 1}"
						>
							{#each available(pick.id) as n (n.id)}
								<option value={n.id}>{n.shortName}</option>
							{/each}
						</select>
						<span class="w-12 text-right font-heading text-lg font-semibold tabular-nums">
							{percents[i]}%
						</span>
						<button
							type="button"
							class="grid h-9 w-9 place-items-center rounded-full text-mocha hover:bg-tile disabled:opacity-30"
							aria-label="Remove {ngoById.get(pick.id)?.shortName}"
							disabled={picks.length === 1}
							onclick={() => picks.splice(i, 1)}
						>
							<Icon name="trash" size={18} />
						</button>
					</div>
					<input
						type="range"
						min="0"
						max="100"
						bind:value={pick.weight}
						class="mt-2 w-full accent-clay"
						aria-label="Share for {ngoById.get(pick.id)?.shortName}"
					/>
					<input type="hidden" name="weight" value={percents[i]} />
				</div>
			{/each}
		</div>
		{#if picks.length < 4}
			<button
				type="button"
				class="mt-3 flex items-center gap-1.5 font-bold text-clay"
				onclick={add}
			>
				<Icon name="plus" size={18} /> Add organisation
			</button>
		{/if}
		{#if form && 'giving' in form && form.error}<p class="mt-3 font-bold text-clay" role="alert">
				{form.error}
			</p>{/if}
		{#if form && 'saved' in form}<p class="mt-3 font-bold text-sage" role="status">Saved!</p>{/if}
		<Button type="submit" block disabled={busy} class="mt-4">Save</Button>
	</form>

	<section class="mt-5 rounded-card border-2 border-dashed border-caramel p-4">
		<h2 class="flex items-center gap-2 text-xl"><Icon name="forward" /> Demo time machine</h2>
		<p class="mt-1 text-sm text-mocha">
			Donations are simulated. Jump ahead to see daily tokens and loyalty rewards.
			{#if data.user.timeOffsetDays}<span class="font-bold">
					You are {data.user.timeOffsetDays} days in the future.
				</span>{/if}
		</p>
		<form method="POST" action="?/time" use:enhance={submit} class="mt-3 grid grid-cols-3 gap-2">
			<Button type="submit" name="days" value="1" variant="secondary" size="sm" disabled={busy}>
				+1 day
			</Button>
			<Button type="submit" name="days" value="7" variant="secondary" size="sm" disabled={busy}>
				+1 week
			</Button>
			<Button type="submit" name="days" value="30" variant="secondary" size="sm" disabled={busy}>
				+1 month
			</Button>
		</form>
		{#if form && 'skipped' in form}<p class="mt-2 text-sm font-bold text-sage" role="status">
				Skipped {form.skipped} day{form.skipped === 1 ? '' : 's'} ahead.
			</p>{/if}
	</section>

	<form method="POST" action="/logout" class="mt-6">
		<Button type="submit" variant="danger" block><Icon name="logout" size={18} /> Log out</Button>
	</form>
</main>

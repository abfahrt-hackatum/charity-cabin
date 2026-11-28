<script lang="ts">
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import SplitSliders from '#lib/components/SplitSliders.svelte';
	import { normalisePercents, rebalance, type SplitRow } from '#lib/domain.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// editable copy of the saved giving settings
	let amount = $state(0);
	/** Chosen NGO ids and their integer shares (sum 100), same order. */
	let picks = $state<string[]>([]);
	let shares = $state<number[]>([]);
	$effect.pre(() => {
		amount = data.user.monthlyAmount;
		picks = data.allocations.map((a) => a.ngoId);
		shares = normalisePercents(data.allocations.map((a) => a.percent));
	});
	let busy = $state(false);

	const ngoById = $derived(new Map(data.ngos.map((n) => [n.id, n])));
	const rows = $derived(
		picks.map((id) => ({
			id,
			name: ngoById.get(id)?.shortName ?? id,
			color: ngoById.get(id)?.color ?? '#8A6550'
		}))
	);
	const available = (current?: string) =>
		data.ngos.filter((n) => n.id === current || !picks.includes(n.id));

	/** New organisations get an equal share; the others shrink proportionally. */
	function add() {
		const next = available()[0];
		if (!next) return;
		picks = [...picks, next.id];
		shares = rebalance([...shares, 0], picks.length - 1, Math.floor(100 / picks.length));
	}
	function remove(i: number) {
		picks = picks.filter((_, j) => j !== i);
		shares = normalisePercents(shares.filter((_, j) => j !== i));
	}
	function swap(i: number, id: string) {
		picks = picks.map((p, j) => (j === i ? id : p));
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

	<form method="POST" action="?/giving" use:enhance={submit} class="mt-5">
		<div class="card p-4">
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
		</div>

		<h2 class="mt-6 mb-1 text-xl">Your split</h2>
		<p class="mb-3 text-sm text-mocha">
			Drag a slider and the others adjust, so it always adds up to 100%.
		</p>
		<SplitSliders {rows} bind:shares>
			{#snippet title(row: SplitRow, i: number)}
				<select
					name="ngo"
					value={row.id}
					onchange={(e) => swap(i, e.currentTarget.value)}
					class="w-full truncate border-0! bg-transparent! py-0 pl-0 font-heading text-lg font-semibold focus:ring-0"
					aria-label="Organisation {i + 1}"
				>
					{#each available(row.id) as n (n.id)}
						<option value={n.id}>{n.shortName}</option>
					{/each}
				</select>
			{/snippet}
			{#snippet actions(row: SplitRow, i: number)}
				<button
					type="button"
					class="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-mocha hover:bg-tile disabled:opacity-30"
					aria-label="Remove {row.name}"
					disabled={picks.length === 1}
					onclick={() => remove(i)}
				>
					<Icon name="trash" size={18} />
				</button>
			{/snippet}
		</SplitSliders>
		{#each picks as id, i (id)}
			<input type="hidden" name="weight" value={shares[i]} />
		{/each}
		{#if picks.length < 4}
			<button
				type="button"
				class="mx-auto mt-4 flex items-center gap-1.5 font-bold text-clay"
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
			Donations are simulated. Jump ahead to see daily glimmers and loyalty rewards.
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

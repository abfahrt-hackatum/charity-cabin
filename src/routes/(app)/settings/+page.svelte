<script lang="ts">
	import { resolve } from '$app/paths';
	import { applyAction, enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import SplitSliders from '#lib/components/SplitSliders.svelte';
	import { normalisePercents, rebalance, type SplitRow } from '#lib/domain.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// editable copy of the saved giving settings
	let amount = $state(0);
	/** Chosen NGO ids and their exact shares (sum 100, a third is 33.333), same order. */
	let picks = $state<string[]>([]);
	let shares = $state<number[]>([]);
	$effect.pre(() => {
		amount = data.user.monthlyAmount;
		picks = data.allocations.map((a) => a.ngoId);
		shares = normalisePercents(data.allocations.map((a) => a.percent));
	});
	let busy = $state(false);

	/** Pending amount change of a running Stripe subscription, until the donor confirms or keeps. */
	let dismissed = $state(false);
	const confirm = $derived(
		form && 'confirm' in form && form.confirm && !dismissed && form.confirm.to === amount
			? form.confirm
			: null
	);
	const day = (ms: number) =>
		new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

	const ngoById = $derived(new Map(data.ngos.map((n) => [n.id, n])));
	const rows = $derived(
		picks.map((id) => ({
			id,
			name: ngoById.get(id)?.shortName ?? id,
			color: ngoById.get(id)?.color ?? '#8A6550',
			logoUrl: ngoById.get(id)?.logoUrl ?? null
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
	const submit: SubmitFunction = () => {
		busy = true;
		dismissed = false;
		return async ({ result, update }) => {
			// a confirmation question changes nothing: show it without reloading (keeps the inputs)
			if (result.type === 'success' && result.data?.confirm) await applyAction(result);
			else await update({ reset: false });
			busy = false;
		};
	};
</script>

<svelte:head><title>Settings · Charity Cabin</title></svelte:head>

<main class="min-h-dvh px-5 pt-6 pb-10">
	<PageHeader title="Settings" back={resolve('/(app)/room')} />
	<p class="mt-1 text-sm text-mocha">Signed in as {data.user.name} ({data.email})</p>

	<form method="POST" action="?/giving" use:enhance={submit} class="mt-5">
		<div class="card p-4">
			<h2 class="text-xl">Monthly donation</h2>
			<p class="text-sm text-mocha">Changes apply from your next donation month.</p>
			{#if data.payments.enabled}
				<p class="mt-1 text-sm font-bold text-mocha">
					{#if data.payments.subscription}
						{data.payments.subscription.amount} € a month via Stripe. Next payment on {day(
							data.payments.subscription.nextPayment
						)}
					{:else}
						No payment set up yet
					{/if}
				</p>
			{/if}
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
		{#if form && 'saved' in form}<p class="mt-3 font-bold text-sage" role="status">
				{form.changed
					? `Saved! You give ${form.changed.amount} € a month from ${day(form.changed.nextPayment)}.`
					: 'Saved!'}
			</p>{/if}
		{#if !form && data.payment === 'done'}
			<p class="mt-3 font-bold text-sage" role="status">Payment set up. Thank you!</p>
		{:else if !form && data.payment}
			<p class="mt-3 font-bold text-clay" role="alert">
				The payment did not go through. Your monthly donation was not changed.
			</p>
		{/if}
		{#if confirm}
			<div class="mt-4 card p-4" role="alertdialog" aria-labelledby="confirm-title">
				<h3 id="confirm-title" class="text-lg">Change your monthly donation?</h3>
				<p class="mt-1 text-sm text-mocha">
					From <b>{confirm.from} €</b> to <b>{confirm.to} €</b> a month. Nothing is charged today.
					Starting {day(confirm.nextPayment)}, your saved payment method is charged {confirm.to} € every
					month.
				</p>
				<Button
					type="submit"
					name="confirm"
					value={String(confirm.to)}
					block
					disabled={busy}
					class="mt-3"
				>
					Confirm {confirm.to} € a month
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					block
					class="mt-2"
					onclick={() => {
						amount = confirm.from;
						dismissed = true;
					}}
				>
					Keep {confirm.from} €
				</Button>
			</div>
		{:else if data.payments.enabled && !data.payments.subscribed}
			<Button type="submit" block disabled={busy} class="mt-4">Save and set up payment</Button>
			{#if data.payments.skippable}
				<Button
					type="submit"
					name="intent"
					value="skip"
					variant="ghost"
					size="sm"
					block
					disabled={busy}
					class="mt-2"
				>
					Save without payment (demo)
				</Button>
			{/if}
		{:else}
			<Button type="submit" block disabled={busy} class="mt-4">Save</Button>
		{/if}
	</form>

	<section class="mt-5 rounded-card border-2 border-dashed border-caramel p-4">
		<h2 class="flex items-center gap-2 text-xl"><Icon name="forward" /> Demo time machine</h2>
		<p class="mt-1 text-sm text-mocha">
			{data.payments.stripeDonor
				? 'Real payments come from Stripe. Months you skip ahead are added as simulated donations, so you can see glimmers, impact and loyalty rewards grow.'
				: 'Donations are simulated. Jump ahead to see daily glimmers, impact and loyalty rewards.'}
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

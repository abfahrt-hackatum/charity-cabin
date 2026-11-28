<!--
	Demo checkout: what the donor would see on Stripe Checkout, condensed into one sheet with
	Stripe's test card already filled in, so a live pitch shows the payment step in one tap
	instead of typing card data. It charges nothing; `onconfirm` continues like a paid checkout.
-->
<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';

	let {
		amount,
		organisations,
		onconfirm,
		oncancel
	}: {
		/** Monthly amount in euros. */
		amount: number;
		organisations: number;
		onconfirm: () => void;
		oncancel: () => void;
	} = $props();

	let stage = $state<'ready' | 'processing' | 'paid'>('ready');
	const price = $derived(
		new Intl.NumberFormat('en-IE', {
			style: 'currency',
			currency: 'EUR',
			maximumFractionDigits: 0
		}).format(amount)
	);
	const FIELDS = [
		{ label: 'Card number', value: '4242 4242 4242 4242', wide: true },
		{ label: 'Expiry', value: '12 / 34' },
		{ label: 'CVC', value: '123' }
	];

	function pay() {
		if (stage !== 'ready') return;
		stage = 'processing';
		const quick = prefersReducedMotion.current;
		setTimeout(
			() => {
				stage = 'paid';
				setTimeout(onconfirm, quick ? 200 : 450);
			},
			quick ? 300 : 500
		);
	}
</script>

<button
	type="button"
	class="backdrop fixed inset-0 z-20 bg-cocoa/30"
	aria-label="Close checkout"
	disabled={stage !== 'ready'}
	onclick={oncancel}
></button>
<section
	class="sheet-in fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[440px] rounded-t-[28px] bg-card px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgb(154_74_46/0.25)]"
	aria-label="Checkout"
>
	<div class="flex items-center justify-between gap-3">
		<p class="flex items-center gap-2 text-sm font-bold text-mocha">
			<Icon name="lock" size={16} /> Secure checkout
		</p>
		<span class="rounded-full bg-[#FFDE92] px-2.5 py-0.5 text-xs font-bold text-[#8A5A00]">
			Test mode
		</span>
	</div>

	<div class="mt-3 flex items-end justify-between gap-3">
		<div>
			<h2 class="text-2xl">Monthly gift</h2>
			<p class="text-sm text-mocha">
				Split across {organisations}
				{organisations === 1 ? 'organisation' : 'organisations'}
			</p>
		</div>
		<p class="font-heading text-2xl font-semibold tabular-nums">
			{price}
			<span class="text-base text-mocha">a month</span>
		</p>
	</div>

	<!-- the card form, filled with Stripe's test card (the presenter never types) -->
	<div class="mt-4 grid grid-cols-2 gap-2">
		{#each FIELDS as field, i (field.label)}
			<div
				class={['field rounded-xl border-2 border-line px-3 py-2', field.wide && 'col-span-2']}
				style:--i={i}
			>
				<p class="text-[11px] font-bold tracking-wide text-mocha uppercase">{field.label}</p>
				<p class="flex items-center justify-between font-mono text-base tabular-nums">
					{field.value}
					{#if field.wide}
						<span class="rounded bg-[#1A1F71] px-1.5 text-[11px] font-bold text-white italic">
							VISA
						</span>
					{/if}
				</p>
			</div>
		{/each}
	</div>
	<p class="mt-2 text-xs text-mocha">
		Filled in with Stripe's test card. Real donors pay on Stripe Checkout.
	</p>

	<div class="mt-5 flex flex-col items-center gap-2">
		<Button block onclick={pay} disabled={stage !== 'ready'} aria-live="polite">
			{#if stage === 'ready'}
				Subscribe for {price} a month
			{:else if stage === 'processing'}
				<span class="spinner" aria-hidden="true"></span> Processing…
			{:else}
				<span class="pop grid place-items-center"><Icon name="check" size={22} stroke={3} /></span>
				Payment successful
			{/if}
		</Button>
		{#if stage === 'ready'}
			<Button variant="ghost" size="sm" onclick={oncancel}>Not now</Button>
		{/if}
		<p class="text-xs text-mocha">
			Billed monthly. Cancel anytime. Powered by <span class="font-bold text-[#635BFF]">
				stripe
			</span>
		</p>
	</div>
</section>

<style>
	.sheet-in {
		animation: sheet-in 0.28s cubic-bezier(0.22, 1, 0.36, 1);
	}
	.backdrop {
		animation: fade 0.28s ease;
	}
	/* autofill: the fields light up one after another */
	.field {
		animation: autofill 0.9s ease-out both;
		animation-delay: calc(250ms + var(--i) * 120ms);
	}
	.spinner {
		width: 18px;
		height: 18px;
		border: 3px solid rgb(255 255 255 / 0.4);
		border-top-color: white;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}
	.pop {
		animation: pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	@keyframes sheet-in {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes autofill {
		0% {
			background-color: var(--color-card);
		}
		30% {
			background-color: #e8f0fe;
		}
		100% {
			background-color: var(--color-card);
		}
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes pop {
		from {
			transform: scale(0.3);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet-in,
		.backdrop,
		.field,
		.pop {
			animation: none;
		}
		.spinner {
			animation-duration: 1.5s;
		}
	}
</style>

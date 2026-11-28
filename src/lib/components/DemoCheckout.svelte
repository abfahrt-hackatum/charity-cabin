<!--
	Demo checkout: what the donor sees on Stripe Checkout (styled like Stripe's default look),
	condensed into one sheet with Stripe's test card already filled in, so a live pitch shows the
	payment step in one tap instead of typing card data. It charges nothing; `onconfirm`
	continues like a paid checkout.
-->
<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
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
		new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(amount)
	);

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
	class="backdrop fixed inset-0 z-20 bg-black/30"
	aria-label="Close checkout"
	disabled={stage !== 'ready'}
	onclick={oncancel}
></button>
<section
	class="stripe sheet-in fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[440px] rounded-t-2xl bg-white px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
	aria-label="Checkout"
>
	<div class="flex items-center justify-between">
		<p class="text-sm font-medium text-[#30313D]">Charity Cabin</p>
		<span class="rounded bg-[#FFDE92] px-1.5 py-0.5 text-[11px] font-semibold text-[#A05A00]">
			TEST MODE
		</span>
	</div>

	<p class="mt-4 text-sm text-[#6D6E78]">Subscribe to Monthly gift</p>
	<p class="flex items-baseline gap-1.5">
		<span class="text-[32px] font-semibold tracking-tight text-[#30313D] tabular-nums">
			{price}
		</span>
		<span class="text-sm leading-tight text-[#6D6E78]">per<br />month</span>
	</p>
	<p class="text-sm text-[#6D6E78]">
		Shared between {organisations}
		{organisations === 1 ? 'organisation' : 'organisations'}
	</p>

	<!-- the card form, filled with Stripe's test card (the presenter never types) -->
	<p class="mt-5 mb-1.5 text-sm font-medium text-[#30313D]">Card information</p>
	<div class="card rounded-md text-base text-[#30313D] tabular-nums">
		<div class="field flex items-center justify-between px-3 py-2.5" style:--i={0}>
			4242 4242 4242 4242
			<span class="rounded-sm bg-[#1A1F71] px-1 text-[10px] font-bold text-white italic">VISA</span>
		</div>
		<div class="grid grid-cols-2 border-t border-[#E6E6E6]">
			<div class="field px-3 py-2.5" style:--i={1}>12 / 34</div>
			<div class="field border-l border-[#E6E6E6] px-3 py-2.5" style:--i={2}>123</div>
		</div>
	</div>
	<p class="mt-2 text-xs text-[#6D6E78]">Filled in with Stripe's test card.</p>

	<button type="button" class="pay mt-5" onclick={pay} disabled={stage !== 'ready'}>
		<span aria-live="polite" class="flex items-center justify-center gap-2">
			{#if stage === 'ready'}
				Subscribe
			{:else if stage === 'processing'}
				<span class="spinner" aria-hidden="true"></span>
				<span class="sr-only">Processing</span>
			{:else}
				<span class="pop grid place-items-center"><Icon name="check" size={22} stroke={3} /></span>
				<span class="sr-only">Payment successful</span>
			{/if}
		</span>
	</button>
	{#if stage === 'ready'}
		<button type="button" class="mt-2 w-full py-2 text-sm text-[#6D6E78]" onclick={oncancel}>
			Cancel
		</button>
	{/if}
	<p class="mt-2 text-center text-xs text-[#A3A3A8]">
		Powered by <span class="font-bold tracking-tight">stripe</span>
	</p>
</section>

<style>
	/* Stripe's default checkout look: system font, light borders, blue button */
	.stripe {
		font-family:
			-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif;
		box-shadow: 0 -8px 30px -12px rgb(0 0 0 / 0.25);
	}
	.card {
		border: 1px solid #e6e6e6;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.03),
			0 3px 6px rgb(0 0 0 / 0.02);
		overflow: hidden;
	}
	.pay {
		display: block;
		width: 100%;
		height: 48px;
		border-radius: 6px;
		background: #0570de;
		color: white;
		font-size: 16px;
		font-weight: 600;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.08),
			0 2px 4px rgb(5 112 222 / 0.25);
		transition:
			background-color 200ms ease,
			transform 80ms ease;
	}
	.pay:active {
		transform: scale(0.99);
	}
	.pay:disabled {
		cursor: default;
	}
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
		width: 20px;
		height: 20px;
		border: 2.5px solid rgb(255 255 255 / 0.35);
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
			background-color: white;
		}
		30% {
			background-color: #e8f0fe;
		}
		100% {
			background-color: white;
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
		.pay:active {
			transform: none;
		}
	}
</style>

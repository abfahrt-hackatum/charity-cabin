<script lang="ts">
	import { fade } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import DonationChart from '../DonationChart.svelte';
	import { rise } from '../motion';

	let { step }: { step: number } = $props();

	const HEADLINES = [
		'A relief NGO needs a steady budget. Donations fall short.',
		'Then an earthquake hits. Donations skyrocket.',
		'Weeks later, the news moves on. Donations drop even lower.',
		'Spikes can’t pay salaries. NGOs need income they can plan.'
	];
</script>

<div class="absolute top-[100px] left-[140px] w-[1640px]">
	<p class="kicker" in:rise>The problem</p>
	<div class="relative mt-6 h-[200px]">
		{#key step}
			<h2
				class="absolute inset-x-0 top-0 text-[80px] leading-[1.05]"
				in:rise={{ y: 24, duration: 600 }}
				out:fade={{ duration: prefersReducedMotion.current ? 0 : 150 }}
			>
				{HEADLINES[Math.min(step, HEADLINES.length - 1)]}
			</h2>
		{/key}
	</div>
</div>

<div class="absolute top-[410px] left-[140px] w-[1640px]" in:rise={{ delay: 150 }}>
	<!-- the earthquake step shakes the chart while the spike shoots up -->
	<div class:quake={step === 1}>
		<DonationChart {step} />
	</div>
</div>

<p class="absolute right-[140px] bottom-[44px] text-[24px] font-bold text-caramel">
	Illustrative example
</p>

<style>
	.quake {
		animation: quake 0.9s linear 0.15s both;
	}
	/* a hard jolt that fades out, like a real tremor */
	@keyframes quake {
		0%,
		100% {
			transform: none;
		}
		8% {
			transform: translate(-18px, 6px) rotate(-0.6deg);
		}
		16% {
			transform: translate(16px, -8px) rotate(0.5deg);
		}
		26% {
			transform: translate(-14px, 4px) rotate(-0.4deg);
		}
		36% {
			transform: translate(11px, -5px) rotate(0.3deg);
		}
		48% {
			transform: translate(-7px, 3px) rotate(-0.2deg);
		}
		62% {
			transform: translate(4px, -2px);
		}
		78% {
			transform: translate(-2px, 1px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.quake {
			animation: none;
		}
	}
</style>

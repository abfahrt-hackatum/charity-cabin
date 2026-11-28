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
	<DonationChart {step} />
</div>

<p class="absolute right-[140px] bottom-[44px] text-[24px] font-bold text-caramel">
	Illustrative example
</p>

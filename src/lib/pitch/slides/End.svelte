<script lang="ts">
	import Glimmer from '#lib/components/Glimmer.svelte';
	import { rise } from '../motion';

	let { host }: { host: string } = $props();
</script>

<!-- mirrors the title slide (same sun, sparkles, logo and title spot), so the name is the last
     thing the judges see -->
<div class="sun" in:rise={{ y: 0, duration: 1200 }}></div>
<div class="sparkle a" in:rise={{ delay: 700 }}><Glimmer size={72} animated /></div>
<div class="sparkle b" in:rise={{ delay: 900 }}><Glimmer size={44} animated /></div>

<div class="absolute top-0 left-[160px] flex h-[1080px] w-[1000px] flex-col justify-center">
	<img src="/cabin/logo.svg" alt="" class="mb-10 h-[120px] w-[120px]" in:rise />
	<h1 class="text-[150px] leading-[0.95] tracking-tight" in:rise={{ delay: 120 }}>Charity Cabin</h1>
	<p class="mt-10 text-[50px] leading-tight font-bold text-mocha" in:rise={{ delay: 260 }}>
		Steady income for NGOs.<br /><span class="text-clay">A cozy ritual for you.</span>
	</p>
	<p class="url mt-16 self-start" in:rise={{ delay: 420 }}>
		<Glimmer size={52} animated />
		{host}
	</p>
	<p class="mt-12 font-heading text-[64px] font-semibold" in:rise={{ delay: 560 }}>Thank you!</p>
</div>

<style>
	.sun {
		position: absolute;
		left: 1150px;
		top: 130px;
		width: 760px;
		height: 760px;
		border-radius: 50%;
		background: var(--color-sand);
	}
	.sparkle {
		position: absolute;
	}
	.a {
		left: 1130px;
		top: 190px;
	}
	.b {
		left: 1800px;
		top: 760px;
	}
	.url {
		display: inline-flex;
		align-items: center;
		gap: 20px;
		padding: 18px 40px 18px 28px;
		border-radius: 999px;
		background: var(--color-clay);
		box-shadow: var(--shadow-press);
		color: white;
		font-family: var(--font-heading);
		font-weight: 600;
		font-size: 48px;
		white-space: nowrap;
	}
</style>

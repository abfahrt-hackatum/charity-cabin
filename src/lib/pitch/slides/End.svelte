<script lang="ts">
	import Glimmer from '#lib/components/Glimmer.svelte';
	import { rise } from '../motion';

	let { host }: { host: string } = $props();
</script>

<div class="sun" in:rise={{ y: 0, duration: 1200 }}></div>

<div class="absolute top-[180px] left-[160px] w-[1040px]">
	<p class="kicker" in:rise>Charity Cabin</p>
	<h2 class="mt-8 text-[84px] leading-[1.05]" in:rise={{ delay: 100 }}>
		Steady income for NGOs.<br /><span class="text-clay">A cozy ritual for you.</span>
	</h2>
	<div class="mt-16" in:rise={{ delay: 300 }}>
		<p class="text-[36px] font-bold text-mocha">Build your cabin today</p>
		<p class="url mt-4">
			<Glimmer size={52} animated />
			{host}
		</p>
	</div>
	<p class="mt-16 font-heading text-[64px] font-semibold" in:rise={{ delay: 500 }}>Thank you!</p>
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
	}
</style>

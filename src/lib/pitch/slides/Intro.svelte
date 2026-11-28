<script lang="ts">
	import Glimmer from '#lib/components/Glimmer.svelte';
	import { rise } from '../motion';
</script>

<!-- soft sun behind the phone -->
<div class="sun" in:rise={{ y: 0, duration: 1200 }}></div>
<div class="sparkle a" in:rise={{ delay: 700 }}><Glimmer size={72} animated /></div>
<div class="sparkle b" in:rise={{ delay: 900 }}><Glimmer size={44} animated /></div>

<div class="absolute top-0 left-[160px] flex h-[1080px] w-[1000px] flex-col justify-center">
	<img src="/cabin/logo.svg" alt="" class="mb-10 h-[120px] w-[120px]" in:rise />
	<h1 class="text-[150px] leading-[0.95] tracking-tight" in:rise={{ delay: 120 }}>Charity Cabin</h1>
	<p class="mt-10 text-[50px] leading-tight font-bold text-mocha" in:rise={{ delay: 260 }}>
		Donate monthly to real charities.<br />Every euro builds your cozy cabin.<br />
		<span class="text-clay">See the impact you create.</span>
	</p>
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
</style>

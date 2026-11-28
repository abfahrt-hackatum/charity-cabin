<!--
	Glimmer balance. When the amount goes up it counts up (after `delay` ms, so collected
	glimmers can fly in first) and gives a little bounce on arrival.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { glimmers } from '#lib/domain.js';
	import Glimmer from './Glimmer.svelte';

	let {
		amount,
		animated = false,
		delay = 0,
		ref = $bindable()
	}: { amount: number; animated?: boolean; delay?: number; ref?: HTMLElement } = $props();

	const shown = new Tween(
		untrack(() => amount),
		{ duration: 700, easing: cubicOut }
	);
	let bump = $state(false);
	let last = shown.target;

	$effect(() => {
		const next = amount;
		const up = next > last;
		last = next;
		const calm = prefersReducedMotion.current;
		void shown.set(next, calm ? { duration: 0 } : { delay: up ? delay : 0 }).then(() => {
			if (!up) return;
			bump = true;
			setTimeout(() => (bump = false), 450);
		});
	});
</script>

<span
	bind:this={ref}
	class="inline-flex items-center gap-2 rounded-full border-2 border-line bg-card px-4 py-1.5 font-heading text-base font-semibold tabular-nums"
	class:bump
	aria-label={glimmers(amount)}
>
	<Glimmer size={22} {animated} />
	{Math.round(shown.current)}
</span>

<style>
	.bump {
		animation: bump 0.45s cubic-bezier(0.3, 1.6, 0.5, 1);
	}
	@keyframes bump {
		40% {
			transform: scale(1.15);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bump {
			animation: none;
		}
	}
</style>

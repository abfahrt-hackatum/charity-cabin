<!--
	Text next to the live phone: a "Live" kicker, a headline and a short list. Items with `match`
	follow the demo: the item for the page the phone shows is highlighted, earlier ones get a tick.
-->
<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { untrack } from 'svelte';
	import { backOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { scale } from 'svelte/transition';
	import type { LiveItem, PhoneContext, PhoneMatch } from '../deck';
	import { rise } from '../motion';

	let {
		kicker,
		headline,
		items,
		footer,
		phone
	}: {
		kicker: string;
		headline: string;
		items: LiveItem[];
		footer?: string;
		phone: PhoneContext;
	} = $props();

	const matchesOne = (m: PhoneMatch) =>
		!!phone.path?.startsWith(m.path) &&
		(m.step === undefined || m.step === phone.onboardingStep) &&
		(m.section === undefined || !!phone.section?.startsWith(m.section)) &&
		(m.sheet === undefined || !!phone.sheet?.endsWith(m.sheet));
	const matches = (m: LiveItem['match']) =>
		!!m && (Array.isArray(m) ? m.some(matchesOne) : matchesOne(m));

	const current = $derived(items.findLastIndex((item) => matches(item.match)));
	/**
	 * The list tells the story of this slide, so it never goes backwards: after buying, the app
	 * returns to the room, but "Shop" stays done. (Resets when the slide is shown again.)
	 */
	let reached = $state(-1);
	$effect(() => {
		if (current > untrack(() => reached)) reached = current;
	});
	const active = $derived(Math.max(current, reached));
	/** How far the rail between the step circles is filled (0 … 1). */
	const progress = $derived(items.length > 1 ? Math.max(0, active) / (items.length - 1) : 0);
</script>

<div class="absolute top-[120px] left-[780px] w-[1000px]">
	<p class="kicker" in:rise={{ delay: 250 }}>
		<span class="dot"></span>{kicker}
	</p>
	<h2 class="mt-6 text-[84px] leading-[1.05]" in:rise={{ delay: 330 }}>{headline}</h2>

	<!-- a timeline: the rail fills up to the step the demo is on -->
	<ol class="relative mt-12 flex flex-col gap-4" style:--progress={progress}>
		{#if items.length > 1}
			<span class="rail" aria-hidden="true" in:rise={{ delay: 450 }}></span>
			<span class="rail fill" aria-hidden="true"></span>
		{/if}
		{#each items as item, i (item.title)}
			{@const done = active >= 0 && i < active}
			<li
				class="item"
				class:active={i === active}
				class:done
				class:upcoming={active >= 0 && i > active}
				in:rise={{ delay: 450 + i * 110 }}
			>
				<span class="num">
					{#if done}
						<span
							class="grid place-items-center"
							in:scale={{
								start: 0.3,
								duration: prefersReducedMotion.current ? 0 : 420,
								easing: backOut
							}}
						>
							<Icon name="check" size={34} stroke={3} />
						</span>
					{:else}
						{i + 1}
					{/if}
				</span>
				{item.title}
			</li>
		{/each}
	</ol>

	{#if footer}
		<p class="mt-12 text-[40px] leading-snug font-bold text-mocha" in:rise={{ delay: 900 }}>
			{footer}
		</p>
	{/if}
</div>

<style>
	.dot {
		/* inline-block: the shared .kicker style sets the pill's display */
		display: inline-block;
		position: relative;
		margin-right: 14px;
		vertical-align: 0.1em;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--color-terracotta);
		animation: beat 1.6s ease-in-out infinite;
	}
	/* the ripple only scales and fades (composited), no box-shadow repaint per frame */
	.dot::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: rgb(217 111 79 / 0.45);
		animation: ripple 1.6s ease-out infinite;
	}
	@keyframes beat {
		50% {
			transform: scale(0.85);
		}
	}
	@keyframes ripple {
		0% {
			transform: scale(1);
			opacity: 1;
		}
		70%,
		100% {
			transform: scale(2.25);
			opacity: 0;
		}
	}
	.item {
		display: flex;
		align-items: center;
		gap: 28px;
		padding: 18px 28px;
		border: 3px solid transparent;
		border-radius: 28px;
		font-family: var(--font-heading);
		font-weight: 600;
		font-size: 44px;
		line-height: 1.15;
		transition:
			background-color 300ms ease,
			border-color 300ms ease,
			transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1),
			opacity 300ms ease,
			color 300ms ease;
	}
	/* rail through the circle centres (item border 3 + padding 28 + half the 64 px circle) */
	.rail {
		position: absolute;
		left: 61px;
		top: 53px;
		bottom: 53px;
		width: 6px;
		border-radius: 3px;
		background: var(--color-tile);
	}
	.rail.fill {
		background: var(--color-sage);
		transform: scaleY(var(--progress));
		transform-origin: top;
		transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.num {
		position: relative;
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 64px;
		height: 64px;
		border-radius: 50%;
		background: var(--color-tile);
		color: var(--color-mocha);
		font-size: 34px;
		transition:
			background-color 300ms ease,
			color 300ms ease;
	}
	.item.active {
		background: var(--color-card);
		border-color: var(--color-clay);
		box-shadow: var(--shadow-warm);
		transform: translateX(12px);
	}
	.item.active .num {
		background: var(--color-clay);
		color: white;
	}
	.item.done {
		color: var(--color-mocha);
	}
	.item.upcoming {
		opacity: 0.55;
	}
	.item.done .num {
		background: var(--color-sage);
		color: white;
	}
	@media (prefers-reduced-motion: reduce) {
		.dot,
		.dot::after {
			animation: none;
		}
		.dot::after {
			display: none;
		}
		.item.active {
			transform: none;
		}
		.rail.fill {
			transition: none;
		}
	}
</style>

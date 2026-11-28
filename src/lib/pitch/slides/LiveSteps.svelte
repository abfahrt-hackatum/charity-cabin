<!--
	Text next to the live phone: a "Live" kicker, a headline and a short list. Items with `match`
	follow the demo: the item for the page the phone shows is highlighted, earlier ones get a tick.
-->
<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { untrack } from 'svelte';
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
		(m.section === undefined || !!phone.section?.startsWith(m.section));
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
</script>

<div class="absolute top-[120px] left-[780px] w-[1000px]">
	<p class="kicker" in:rise={{ delay: 250 }}>
		<span class="dot"></span>{kicker}
	</p>
	<h2 class="mt-6 text-[84px] leading-[1.05]" in:rise={{ delay: 330 }}>{headline}</h2>

	<ol class="mt-12 flex flex-col gap-4">
		{#each items as item, i (item.title)}
			<li
				class="item"
				class:active={i === active}
				class:done={active >= 0 && i < active}
				in:rise={{ delay: 450 + i * 110 }}
			>
				<span class="num">
					{#if active >= 0 && i < active}
						<Icon name="check" size={34} stroke={3} />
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
			transform 300ms ease,
			color 300ms ease;
	}
	.num {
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
	}
</style>

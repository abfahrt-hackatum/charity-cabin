<!--
	Text next to the phone video: a kicker, a headline and a short numbered list. All items are
	shown at once (they rise in one by one when the slide arrives) and do not follow the video.
-->
<script lang="ts">
	import { rise } from '../motion';

	let {
		kicker,
		headline,
		items,
		footer
	}: {
		kicker: string;
		headline: string;
		items: string[];
		footer?: string;
	} = $props();
</script>

<div class="absolute top-[120px] left-[780px] w-[1000px]">
	<p class="kicker" in:rise={{ delay: 250 }}>
		<span class="dot"></span>{kicker}
	</p>
	<h2 class="mt-6 text-[84px] leading-[1.05]" in:rise={{ delay: 330 }}>{headline}</h2>

	<ol class="mt-12 flex flex-col gap-4">
		{#each items as item, i (item)}
			<li class="item" in:rise={{ delay: 450 + i * 110 }}>
				<span class="num">{i + 1}</span>
				{item}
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
		font-family: var(--font-heading);
		font-weight: 600;
		font-size: 48px;
		line-height: 1.15;
	}
	.num {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 64px;
		height: 64px;
		border-radius: 50%;
		background: var(--color-clay);
		color: white;
		font-size: 34px;
	}
	@media (prefers-reduced-motion: reduce) {
		.dot,
		.dot::after {
			animation: none;
		}
		.dot::after {
			display: none;
		}
	}
</style>

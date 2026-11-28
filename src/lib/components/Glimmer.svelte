<!--
	The in-app currency: a chubby golden sparkle with a glowing inner core, a highlight and a
	tiny companion sparkle. `muted` greys it out (e.g. a price you can't afford yet).
	`animated` adds a slow breathe, a shimmering core and a twinkling companion
	(off for prefers-reduced-motion).
-->
<script lang="ts">
	let {
		size = 16,
		animated = false,
		muted = false
	}: { size?: number; animated?: boolean; muted?: boolean } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	aria-hidden="true"
	class="shrink-0 overflow-visible"
	class:animated
	class:muted
>
	<path
		class="mini"
		d="M19.5 1 Q20.2 3.8 23 4.5 Q20.2 5.2 19.5 8 Q18.8 5.2 16 4.5 Q18.8 3.8 19.5 1Z"
		fill="var(--g-fill)"
		stroke="var(--g-edge)"
		stroke-width="1"
		stroke-linejoin="round"
	/>
	<g class="body">
		<path
			d="M11 2.75 Q13.9 10.1 20.2 13 Q13.9 15.9 11 23.25 Q8.1 15.9 1.8 13 Q8.1 10.1 11 2.75Z"
			fill="var(--g-fill)"
			stroke="var(--g-edge)"
			stroke-width="1.6"
			stroke-linejoin="round"
		/>
		<path
			class="core"
			d="M11 7.5 Q12.35 11.6 15.8 13 Q12.35 14.4 11 18.5 Q9.65 14.4 6.2 13 Q9.65 11.6 11 7.5Z"
			fill="var(--g-core)"
		/>
		<ellipse
			cx="9.4"
			cy="10.3"
			rx="0.8"
			ry="1.85"
			transform="rotate(28 9.4 10.3)"
			fill="#FFFDF8"
			opacity="0.9"
		/>
		<circle cx="12.9" cy="15.5" r="0.58" fill="#FFFDF8" opacity="0.7" />
	</g>
</svg>

<style>
	svg {
		--g-fill: #f2b544;
		--g-edge: #d48a1c;
		--g-core: #fcd987;
	}
	svg.muted {
		--g-fill: #ddd0c3;
		--g-edge: #b7a493;
		--g-core: #ebe2d8;
	}
	.body,
	.mini,
	.core {
		transform-box: fill-box;
		transform-origin: center;
	}
	.animated .body {
		animation: breathe 3.2s ease-in-out infinite;
	}
	.animated .mini {
		animation: twinkle 1.6s ease-in-out infinite;
	}
	.animated .core {
		animation: shimmer 3.2s ease-in-out infinite;
	}
	@keyframes breathe {
		0%,
		100% {
			transform: scale(1) rotate(-5deg);
		}
		50% {
			transform: scale(1.08) rotate(5deg);
		}
	}
	@keyframes twinkle {
		0%,
		100% {
			transform: scale(0.45) rotate(0deg);
			opacity: 0.35;
		}
		50% {
			transform: scale(1.1) rotate(45deg);
			opacity: 1;
		}
	}
	@keyframes shimmer {
		0%,
		100% {
			transform: scale(0.85);
			opacity: 0.7;
		}
		50% {
			transform: scale(1.1);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.animated .body,
		.animated .mini,
		.animated .core {
			animation: none;
		}
	}
</style>

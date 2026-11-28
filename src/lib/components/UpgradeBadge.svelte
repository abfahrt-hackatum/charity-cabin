<!--
	"Upgrade ready" cue in the room: a round cream badge with a chunky sage plus. Built in layers
	like the Glimmer: a caramel underside for thickness, a caramel edge, a
	cream→sand gradient and a glossy highlight; the plus has a gradient body, a darker edge, a
	lighter core and a highlight. Colours from DESIGN_DOCUMENT.md.

	Motion: pops in, floats, a soft sage "ready" ring pulses out, the plus does a squash & stretch
	beat while its core shimmers, the gloss glints and tiny sparkles drift up. Squishes when
	pressed. Everything is off for prefers-reduced-motion.
-->
<script lang="ts">
	/** Seconds to offset the loops, so several badges don't move in sync. */
	let { delay = 0 }: { delay?: number } = $props();

	const uid = $props.id();
	const sparkle = (x: number, y: number, r: number) =>
		`M${x} ${y - r}Q${x + r * 0.22} ${y - r * 0.22} ${x + r} ${y}Q${x + r * 0.22} ${y + r * 0.22} ${x} ${y + r}Q${x - r * 0.22} ${y + r * 0.22} ${x - r} ${y}Q${x - r * 0.22} ${y - r * 0.22} ${x} ${y - r}Z`;
	/** A plus centred on (cx, cy) with half-length l and half-width w. */
	const plus = (cx: number, cy: number, l: number, w: number) =>
		`M${cx - w} ${cy - l}H${cx + w}V${cy - w}H${cx + l}V${cy + w}H${cx + w}V${cy + l}H${cx - w}V${cy + w}H${cx - l}V${cy - w}H${cx - w}Z`;
</script>

<span class="cue" aria-hidden="true" style:--delay="{-delay}s">
	<span class="float">
		<svg viewBox="0 0 44 44" width="44" height="44" class="overflow-visible">
			<defs>
				<linearGradient
					id="{uid}-cream"
					x1="0"
					y1="4"
					x2="0"
					y2="38"
					gradientUnits="userSpaceOnUse"
				>
					<stop offset="0" stop-color="#FFFDF8" />
					<stop offset="1" stop-color="#F5DFC2" />
				</linearGradient>
				<linearGradient
					id="{uid}-sage"
					x1="0"
					y1="10"
					x2="0"
					y2="32"
					gradientUnits="userSpaceOnUse"
				>
					<stop offset="0" stop-color="#8DC2A7" />
					<stop offset="1" stop-color="#5C9178" />
				</linearGradient>
			</defs>

			<!-- "ready" ping -->
			<circle class="ping" cx="22" cy="20" r="17" fill="none" stroke="#6FA38A" stroke-width="2.5" />

			<!-- badge: underside (thickness), body with caramel edge, inner rim, gloss -->
			<circle cx="22" cy="23" r="17" fill="#C9A27C" />
			<circle cx="22" cy="20" r="17" fill="url(#{uid}-cream)" stroke="#C9A27C" stroke-width="2.2" />
			<circle
				cx="22"
				cy="20"
				r="13.2"
				fill="none"
				stroke="#F1D8B8"
				stroke-width="1.2"
				opacity="0.9"
			/>
			<ellipse
				class="gloss"
				cx="14.5"
				cy="10.8"
				rx="5"
				ry="2.1"
				transform="rotate(-35 14.5 10.8)"
				fill="#fff"
				opacity="0.95"
			/>

			<!-- plus: edge + gradient body, shimmering core, highlight -->
			<g class="plus">
				<path
					d={plus(22, 20, 10, 3.8)}
					fill="url(#{uid}-sage)"
					stroke="#44725C"
					stroke-width="1.7"
					stroke-linejoin="round"
				/>
				<path class="core" d={plus(22, 20, 6.4, 1.3)} fill="#B7DECA" />
				<ellipse cx="19.6" cy="12.6" rx="0.8" ry="2" fill="#fff" opacity="0.9" />
			</g>

			<!-- sparkles drifting up -->
			<path
				class="drift drift-0"
				d={sparkle(5, 12, 2.4)}
				fill="#F2B544"
				stroke="#D48A1C"
				stroke-width="0.7"
			/>
			<path
				class="drift drift-1"
				d={sparkle(39, 30, 1.9)}
				fill="#FCD987"
				stroke="#D48A1C"
				stroke-width="0.6"
			/>
		</svg>
	</span>
</span>

<style>
	.cue {
		display: block;
		animation: pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
		transform-origin: 50% 50%;
	}
	.float {
		position: relative;
		display: block;
		transform-origin: 50% 50%;
		filter: drop-shadow(0 6px 7px rgb(154 74 46 / 0.3));
		animation: float 3s ease-in-out var(--delay, 0s) infinite;
		transition: transform 0.12s ease-out;
	}
	svg :global(*) {
		transform-box: fill-box;
	}
	.ping {
		transform-origin: center;
		opacity: 0;
		animation: ping 2.4s ease-out var(--delay, 0s) infinite;
	}
	.plus {
		transform-origin: center;
		animation: beat 2.4s cubic-bezier(0.45, 0, 0.3, 1) var(--delay, 0s) infinite;
	}
	.core {
		transform-origin: center;
		animation: shimmer 2.4s ease-in-out var(--delay, 0s) infinite;
	}
	.gloss {
		animation: glint 3s ease-in-out var(--delay, 0s) infinite;
	}
	.drift {
		transform-origin: center;
		opacity: 0;
		animation: drift 3s ease-out var(--delay, 0s) infinite;
	}
	.drift-1 {
		animation-delay: calc(var(--delay, 0s) - 1.5s);
	}
	:global(button:active) .float {
		transform: scale(0.86, 0.9);
	}
	:global(button:focus-visible) .float {
		outline: 3px solid var(--color-clay);
		outline-offset: 3px;
		border-radius: 999px;
	}

	@keyframes pop {
		0% {
			transform: scale(0);
			opacity: 0;
		}
		60% {
			opacity: 1;
		}
	}
	@keyframes float {
		0%,
		100% {
			translate: 0 0;
		}
		50% {
			translate: 0 -4px;
		}
	}
	@keyframes ping {
		0%,
		50% {
			transform: scale(1);
			opacity: 0;
		}
		55% {
			opacity: 0.55;
		}
		100% {
			transform: scale(1.45);
			opacity: 0;
		}
	}
	/* anticipation squash, pop big, settle */
	@keyframes beat {
		0%,
		50%,
		100% {
			transform: scale(1);
		}
		56% {
			transform: scale(0.86);
		}
		66% {
			transform: scale(1.16);
		}
		78% {
			transform: scale(0.97);
		}
	}
	@keyframes shimmer {
		0%,
		100% {
			transform: scale(0.85);
			opacity: 0.55;
		}
		66% {
			transform: scale(1.08);
			opacity: 1;
		}
	}
	@keyframes glint {
		0%,
		100% {
			opacity: 0.95;
		}
		50% {
			opacity: 0.5;
		}
	}
	@keyframes drift {
		0% {
			transform: translateY(4px) scale(0.3);
			opacity: 0;
		}
		25% {
			opacity: 1;
		}
		70% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(-12px) scale(1);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.cue,
		.float,
		.ping,
		.plus,
		.core,
		.gloss {
			animation: none;
		}
		.drift {
			display: none;
		}
	}
</style>

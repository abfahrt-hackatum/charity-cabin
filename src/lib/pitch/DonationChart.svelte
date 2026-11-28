<!--
	Illustrative donations of a relief NGO over half a year (weekly), drawn step by step:
	0 regular donations below the monthly need, 1 earthquake spike, 2 drop below the start,
	3 the shortfall is shaded. The line is revealed with a tween; a dot rides its tip.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { Tween, prefersReducedMotion } from 'svelte/motion';

	let { step }: { step: number } = $props();

	const W = 1640;
	const H = 600;
	const PAD = { left: 20, right: 330, top: 40, bottom: 84 };
	const WEEKS = 26;
	const MAX = 300;
	const NEED = 100;
	const QUAKE = 10;
	const BEFORE = 68;

	const x = (w: number) => PAD.left + (w / WEEKS) * (W - PAD.left - PAD.right);
	const y = (v: number) => PAD.top + (1 - v / MAX) * (H - PAD.top - PAD.bottom);

	/** Donations in week w (in % of the monthly need). */
	function value(w: number) {
		const before = BEFORE + 5 * Math.sin(w * 1.7);
		const after = 34 + 4 * Math.sin(w * 1.3);
		const blend = Math.min(1, Math.max(0, (w - 11) / 3));
		const base = (1 - blend) * before + blend * after;
		const spike =
			w < QUAKE
				? 0
				: w < QUAKE + 0.6
					? 235 * ((w - QUAKE) / 0.6) ** 1.5
					: 235 * Math.exp(-(w - QUAKE - 0.6) * 1.4);
		return base + spike;
	}

	const samples = Array.from({ length: WEEKS * 20 + 1 }, (_, i) => i / 20);
	const line = samples
		.map((w, i) => `${i ? 'L' : 'M'}${x(w).toFixed(1)},${y(value(w)).toFixed(1)}`)
		.join('');
	// shortfall: between the need line and the donations wherever they are below it
	const gap =
		samples
			.map((w, i) => `${i ? 'L' : 'M'}${x(w).toFixed(1)},${y(Math.min(NEED, value(w))).toFixed(1)}`)
			.join('') + `L${x(WEEKS)},${y(NEED)}L${x(0)},${y(NEED)}Z`;

	const REVEAL = [QUAKE - 0.3, QUAKE + 0.6, WEEKS, WEEKS];
	const reveal = new Tween(0, { easing: cubicInOut });
	$effect(() => {
		const target = REVEAL[Math.min(step, REVEAL.length - 1)];
		// untracked: reading the tween here would restart it on every frame
		const distance = Math.abs(target - untrack(() => reveal.current));
		void reveal.set(target, {
			duration: prefersReducedMotion.current ? 0 : Math.min(2200, 400 + distance * 160)
		});
	});

	const tip = $derived({ x: x(reveal.current), y: y(value(reveal.current)) });
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
</script>

<svg
	viewBox="0 0 {W} {H}"
	class="w-full overflow-visible"
	role="img"
	aria-label="Donations over time"
>
	<defs>
		<clipPath id="reveal">
			<rect x="0" y="-40" width={tip.x} height={H + 80} />
		</clipPath>
	</defs>

	<!-- month axis -->
	<line x1={x(0)} x2={x(WEEKS)} y1={H - PAD.bottom} y2={H - PAD.bottom} class="axis" />
	{#each MONTHS as m, i (m)}
		<text x={x(i * (WEEKS / 6) + WEEKS / 12)} y={H - 16} class="month">{m}</text>
	{/each}

	<!-- shortfall (last step) -->
	<path d={gap} class="gap" class:on={step >= 3} clip-path="url(#reveal)" />

	<!-- level before the quake, for comparison once it drops -->
	<g class="fadeable" class:on={step >= 2}>
		<line x1={x(0)} x2={x(WEEKS)} y1={y(BEFORE)} y2={y(BEFORE)} class="before" />
		<text x={x(WEEKS) + 24} y={y(BEFORE) + 34} class="label small">before</text>
	</g>

	<!-- monthly need -->
	<line x1={x(0)} x2={x(WEEKS)} y1={y(NEED)} y2={y(NEED)} class="need" />
	<text x={x(WEEKS) + 24} y={y(NEED) + 2} class="label">monthly need</text>

	<!-- earthquake marker -->
	<g class="fadeable" class:on={step >= 1}>
		<line x1={x(QUAKE)} x2={x(QUAKE)} y1={y(MAX) + 10} y2={H - PAD.bottom} class="quake" />
		<rect x={x(QUAKE) + 52} y={y(MAX) - 10} width="290" height="76" rx="38" class="pill" />
		<text x={x(QUAKE) + 197} y={y(MAX) + 41} class="pill-text">Earthquake</text>
	</g>

	<!-- donations -->
	<path d={line} class="donations" clip-path="url(#reveal)" />
	<circle cx={tip.x} cy={tip.y} r="26" class="tip-ring" />
	<circle cx={tip.x} cy={tip.y} r="14" class="tip" />
</svg>

<style>
	text {
		font-family: var(--font-body);
		font-weight: 700;
	}
	.axis {
		stroke: var(--color-line);
		stroke-width: 4;
	}
	.month {
		fill: var(--color-mocha);
		font-size: 40px;
		text-anchor: middle;
	}
	.need {
		stroke: var(--color-sage);
		stroke-width: 8;
		stroke-dasharray: 22 16;
		stroke-linecap: round;
	}
	.before {
		stroke: var(--color-mocha);
		stroke-width: 5;
		stroke-dasharray: 2 14;
		stroke-linecap: round;
	}
	.label {
		fill: var(--color-sage);
		font-size: 44px;
	}
	.label.small {
		fill: var(--color-mocha);
		font-size: 40px;
	}
	.donations {
		fill: none;
		stroke: var(--color-clay);
		stroke-width: 12;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.tip {
		fill: var(--color-clay);
	}
	.tip-ring {
		fill: rgb(199 96 63 / 0.2);
	}
	.quake {
		stroke: var(--color-cocoa);
		stroke-width: 5;
		stroke-dasharray: 8 12;
	}
	.pill {
		fill: var(--color-cocoa);
	}
	.pill-text {
		fill: var(--color-cream);
		font-family: var(--font-heading);
		font-weight: 600;
		font-size: 42px;
		text-anchor: middle;
	}
	.gap {
		fill: rgb(217 111 79 / 0.3);
		opacity: 0;
		transition: opacity 700ms ease;
	}
	.fadeable {
		opacity: 0;
		transition: opacity 500ms ease;
	}
	.gap.on,
	.fadeable.on {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.gap,
		.fadeable {
			transition: none;
		}
	}
</style>

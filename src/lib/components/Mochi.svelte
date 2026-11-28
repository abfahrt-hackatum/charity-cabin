<script lang="ts">
	import { MOCHI } from '#lib/cabin/art.js';
	import { boxStyle, type Box, type Layer } from '#lib/cabin/canvas.js';
	import {
		BED_LAUNCH,
		FLOOR_HOME,
		MOCHI_EYES,
		bedSpot,
		floorBox,
		floorZIndex,
		footOf,
		hops,
		randomFloorPoint,
		type Point
	} from '#lib/cabin/mochi.js';
	import { tick, untrack } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	/**
	 * Mochi, the plush: wanders across the floor in small squishy hops and, when there is a bed,
	 * now and then leaps onto it and back down. Sits still with prefers-reduced-motion.
	 */
	let {
		layers,
		bedArriving = false
	}: {
		layers: Layer[];
		/** A just bought bed is dropping in: Mochi waits next to it, then hops on once it landed. */
		bedArriving?: boolean;
	} = $props();

	const bed = $derived(bedSpot(layers));
	/** On the bed? null until Mochi first moves: then it starts on the bed when there is one. */
	let onBed = $state<boolean | null>(null);
	let at = $state<Point>(FLOOR_HOME);
	/** 1 = looking left (as drawn), -1 = mirrored, looking right. */
	let face = $state(1);
	/** z-index while in the air (the higher of take-off and landing), so it never dips behind. */
	let flightZ = $state<number | null>(null);
	let busy = $state(false);
	/** Eyes closed for a moment (see the blink loop). */
	let blinking = $state(false);

	const sitting = $derived((onBed ?? !bedArriving) && bed != null);
	const spot = $derived(
		sitting && bed
			? bed
			: { url: MOCHI.floor.url, box: floorBox(onBed === null && bedArriving ? BED_LAUNCH : at) }
	);

	/** A new bed is (or was) dropping in and Mochi still has to hop on (read by the loop). */
	let bedPending = false;
	const eyes = $derived(MOCHI_EYES[spot.url]);

	// the new bed falls from above: Mochi waits beside it, not on it
	$effect.pre(() => {
		if (!bedArriving) return;
		bedPending = true;
		untrack(() => {
			if (busy) return;
			onBed = false;
			at = BED_LAUNCH;
		});
	});
	const zIndex = $derived(flightZ ?? (sitting ? 2 * MOCHI.bedZ : floorZIndex(layers, spot.box)));

	let wrap = $state<HTMLDivElement>();
	let hopper = $state<HTMLDivElement>();
	let body = $state<HTMLDivElement>();

	const rand = (a: number, b: number) => a + Math.random() * (b - a);
	const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
	/** Like sleep, but wakes up early when a new bed arrives. */
	async function nap(ms: number) {
		const end = Date.now() + ms;
		while (Date.now() < end && !bedPending) await sleep(Math.min(100, end - Date.now()));
	}
	const done = (a: Animation) => a.finished.catch(() => {});
	const sq = (sx: number, sy: number) => `scale(${face * sx}, ${sy})`;

	/**
	 * One hop to a new place: squash down, take off stretched, arc through the air, land with a
	 * squash and settle. `size` 0..1 scales how springy it is (1 = the big leap onto the bed).
	 */
	async function hop(to: { bed: boolean; at: Point }, size: number) {
		if (!wrap || !hopper || !body) return;
		const from = spot.box;
		const fromZ = zIndex;
		const toBox: Box = to.bed && bed ? bed.box : floorBox(to.at);
		const f0 = footOf(from);
		const f1 = footOf(toBox);
		if (Math.abs(f1.x - f0.x) > 4) face = f1.x > f0.x ? -1 : 1;
		const ms = 300 + 380 * size;

		busy = true;
		await done(
			body.animate(
				[{ transform: sq(1, 1) }, { transform: sq(1.1 + 0.08 * size, 0.88 - 0.06 * size) }],
				{
					duration: 110 + 60 * size,
					easing: 'ease-out'
				}
			)
		);

		// move to the landing spot, then play the way there backwards from the take-off spot (FLIP)
		onBed = to.bed;
		at = to.at;
		const toZ = to.bed ? 2 * MOCHI.bedZ : floorZIndex(layers, toBox);
		flightZ = Math.max(fromZ, toZ);
		await tick();
		const dx = ((f0.x - f1.x) / toBox.w) * 100;
		const dy = ((f0.y - f1.y) / toBox.h) * 100;
		const s = from.w / toBox.w;
		const lift = ((Math.abs(f1.y - f0.y) / 2 + 22 + 70 * size) / toBox.h) * 100;
		const flight = [
			wrap.animate(
				[{ transform: `translate(${dx}%, ${dy}%) scale(${s})` }, { transform: 'none' }],
				{ duration: ms, easing: 'cubic-bezier(0.3, 0.1, 0.5, 1)' }
			),
			hopper.animate(
				[
					{ transform: 'translateY(0)', easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
					{ transform: `translateY(-${lift}%)`, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
					{ transform: 'translateY(0)' }
				],
				{ duration: ms }
			),
			body.animate(
				[
					{ transform: sq(0.86, 1.16) },
					{ transform: sq(1, 1), offset: 0.45 },
					{ transform: sq(0.94, 1.07) }
				],
				{ duration: ms }
			)
		];
		await Promise.all(flight.map(done));
		flightZ = null;
		await done(
			body.animate(
				[
					{ transform: sq(1.16 + 0.06 * size, 0.84 - 0.04 * size) },
					{ transform: sq(0.95, 1.05), offset: 0.45 },
					{ transform: sq(1.02, 0.98), offset: 0.75 },
					{ transform: sq(1, 1) }
				],
				{ duration: 260 + 120 * size, easing: 'ease-out' }
			)
		);
		busy = false;
	}

	/** Hops across the floor to `to`, with little pauses in between. */
	async function walk(to: Point, alive: () => boolean) {
		if (Math.hypot(to.x - at.x, to.y - at.y) < 4) return;
		for (const stop of hops(at, to)) {
			if (!alive()) return;
			await hop({ bed: false, at: stop }, 0);
			await sleep(rand(40, 220));
		}
	}

	// blinks every few seconds, now and then twice in a row
	$effect(() => {
		if (prefersReducedMotion.current) return;
		let running = true;
		void (async () => {
			while (running) {
				await sleep(rand(1800, 5000));
				for (let n = Math.random() < 0.25 ? 2 : 1; n > 0 && running; n--) {
					blinking = true;
					await sleep(130);
					blinking = false;
					if (n > 1) await sleep(160);
				}
			}
		})();
		return () => {
			running = false;
			blinking = false;
		};
	});

	$effect(() => {
		if (prefersReducedMotion.current) {
			onBed = null;
			at = FLOOR_HOME;
			return;
		}
		let running = true;
		const alive = () => running && !!wrap;
		void (async () => {
			await nap(rand(800, 1800));
			while (alive()) {
				if (bedArriving) {
					await sleep(100);
					continue;
				}
				if (bedPending) {
					// the bed has landed (its drop and squash take ~0.85 s): hop on
					bedPending = false;
					await sleep(1100);
					if (alive() && bed && !sitting) {
						await walk(BED_LAUNCH, alive);
						if (alive() && bed) await hop({ bed: true, at: BED_LAUNCH }, 1);
					}
				} else if (sitting) {
					if (Math.random() < 0.6) await hop({ bed: false, at: BED_LAUNCH }, 0.7);
				} else if (bed && Math.random() < 0.3) {
					await walk(BED_LAUNCH, alive);
					await sleep(rand(300, 700));
					if (alive() && bed) await hop({ bed: true, at: BED_LAUNCH }, 1);
				} else {
					await walk(randomFloorPoint(at), alive);
				}
				await nap(sitting ? rand(2000, 4500) : rand(700, 2200));
			}
		})();
		return () => {
			running = false;
		};
	});
</script>

<div
	bind:this={wrap}
	class="mochi pointer-events-none absolute"
	style="{boxStyle(spot.box)};z-index:{zIndex}"
	aria-hidden="true"
>
	<div bind:this={hopper} class="hopper h-full w-full">
		<div
			bind:this={body}
			class={['body relative h-full w-full', !busy && 'idle']}
			style:--face={face}
		>
			<img src={spot.url} alt="" draggable="false" class="h-full w-full max-w-none" />
			{#if blinking && eyes}
				<svg
					class="absolute inset-0 h-full w-full"
					viewBox="0 0 {eyes.w} {eyes.h}"
					preserveAspectRatio="none"
				>
					{#each eyes.eyes as e, i (i)}
						<ellipse cx={e.cx} cy={e.cy} rx={e.rx + 1.5} ry={e.ry + 1.5} fill={e.skin} />
						<path
							d="M{e.cx - e.rx - 0.5} {e.cy} q{e.rx + 0.5} {e.ry * 0.8} {2 * e.rx + 1} 0"
							fill="none"
							stroke="#24160f"
							stroke-width={Math.max(1.6, e.rx * 0.5)}
							stroke-linecap="round"
						/>
					{/each}
				</svg>
			{/if}
		</div>
	</div>
</div>

<style>
	.mochi,
	.hopper,
	.body {
		transform-origin: 50% 100%;
	}
	.mochi,
	.hopper {
		will-change: transform;
	}
	.body {
		transform: scaleX(var(--face));
	}
	/* resting: breathes with a soft squish */
	.idle {
		animation: breathe 2.8s ease-in-out infinite;
	}
	@keyframes breathe {
		50% {
			transform: scale(calc(var(--face) * 1.04), 0.96);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.idle {
			animation: none;
		}
	}
</style>

<script lang="ts">
	import { MOCHI } from '#lib/cabin/art.js';
	import { CANVAS_H, CANVAS_W, boxStyle, type Box, type Layer } from '#lib/cabin/canvas.js';
	import {
		BED_LAUNCH,
		FLOOR_HOME,
		FLOOR_Z,
		MOCHI_EYES,
		WANDER_AREA,
		bedSpot,
		bottomRows,
		clearOf,
		floorBox,
		floorZIndex,
		footOf,
		hops,
		inside,
		nearestFree,
		onMochi,
		randomFloorPoint,
		walkable,
		type Outline,
		type Point
	} from '#lib/cabin/mochi.js';
	import { tick, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';

	/**
	 * Mochi, the plush: wanders across the floor in small squishy hops and, when there is a bed,
	 * now and then leaps onto it and back down. Tapped (`tapAt`), it bounces up and down for joy.
	 * Sits still with prefers-reduced-motion (a tap then only makes it smile).
	 */
	let {
		layers,
		bedArriving = false,
		sleepy = false
	}: {
		layers: Layer[];
		/** A just bought bed is dropping in: Mochi waits next to it, then hops on once it landed. */
		bedArriving?: boolean;
		/** Lights off: Mochi goes to bed (if there is one) and sleeps until the lights come on. */
		sleepy?: boolean;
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
	/** Happy ^ ^ eyes while it bounces for joy after a tap. */
	let happy = $state(false);
	/** Asleep (lights off): eyes closed, slow breathing, little z's. */
	let asleep = $state(false);

	// --- keeping a realistic distance to the furniture ---
	/** Lowest visible pixel per column of each standing item's art (by url), once loaded. */
	let bottoms = $state<Record<string, Pick<Outline, 'nw' | 'nh' | 'bottom'>>>({});
	const loading: Record<string, true> = {};
	$effect(() => {
		for (const l of layers) {
			if (l.z < FLOOR_Z || bottoms[l.url] || loading[l.url]) continue;
			loading[l.url] = true;
			const img = new Image();
			img.src = l.url;
			img
				.decode()
				.then(() => {
					const c = document.createElement('canvas');
					c.width = img.naturalWidth;
					c.height = img.naturalHeight;
					const ctx = c.getContext('2d', { willReadFrequently: true });
					if (!ctx) return;
					ctx.drawImage(img, 0, 0);
					const data = ctx.getImageData(0, 0, c.width, c.height).data;
					bottoms[l.url] = {
						nw: c.width,
						nh: c.height,
						bottom: bottomRows(data, c.width, c.height)
					};
				})
				.catch(() => {});
		}
	});
	const outlines = $derived<(Outline & { z: number })[]>(
		layers.filter((l) => l.z >= FLOOR_Z).map((l) => ({ box: l.box, z: l.z, ...bottoms[l.url] }))
	);
	/** Spots Mochi may stand on: on the floor, with a realistic distance to all furniture. */
	const free = (p: Point) => inside(WANDER_AREA, p) && clearOf(p, outlines);
	/** Where Mochi takes off for the bed: the free spot nearest to its place on the bed. */
	const launch = $derived(bed ? (nearestFree(footOf(bed.box), free) ?? BED_LAUNCH) : BED_LAUNCH);

	const sitting = $derived((onBed ?? !bedArriving) && bed != null);
	const spot = $derived(
		sitting && bed
			? bed
			: { url: MOCHI.floor.url, box: floorBox(onBed === null && bedArriving ? launch : at) }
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
			at = launch;
		});
	});
	const zIndex = $derived(flightZ ?? (sitting ? 2 * MOCHI.bedZ : floorZIndex(outlines, spot.box)));

	let wrap = $state<HTMLDivElement>();
	let hopper = $state<HTMLDivElement>();
	let body = $state<HTMLDivElement>();

	const pctX = (n: number) => `${(n / CANVAS_W) * 100}%`;
	const pctY = (n: number) => `${(n / CANVAS_H) * 100}%`;
	const rand = (a: number, b: number) => a + Math.random() * (b - a);
	const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
	/** Like sleep, but wakes up early when a new bed arrives or the lights go off / on. */
	async function nap(ms: number) {
		const end = Date.now() + ms;
		while (Date.now() < end && !bedPending && sleepy === asleep)
			await sleep(Math.min(100, end - Date.now()));
	}
	const done = (a: Animation) => a.finished.catch(() => {});
	/** Hops and the happy dance run one after another, never at the same time. */
	let queue: Promise<unknown> = Promise.resolve();
	function exclusive(fn: () => Promise<void>): Promise<void> {
		const run = queue.then(fn);
		queue = run.catch(() => {});
		return run;
	}
	const sq = (sx: number, sy: number) => `scale(${face * sx}, ${sy})`;

	/**
	 * One hop to a new place: squash down, take off stretched, arc through the air, land with a
	 * squash and settle. `size` 0..1 scales how springy it is (1 = the big leap onto the bed).
	 */
	const hop = (to: { bed: boolean; at: Point }, size: number) => exclusive(() => hopNow(to, size));
	/** During a hop: where it took off (Mochi is still on its way, taps there count too). */
	let hopFrom: Box | null = null;
	async function hopNow(to: { bed: boolean; at: Point }, size: number) {
		if (!wrap || !hopper || !body) return;
		// the elements stay usable for this hop even if Mochi is removed meanwhile
		const [w, hp, bd] = [wrap, hopper, body];
		const from = spot.box;
		hopFrom = from;
		const fromZ = zIndex;
		const toBox: Box = to.bed && bed ? bed.box : floorBox(to.at);
		const f0 = footOf(from);
		const f1 = footOf(toBox);
		if (Math.abs(f1.x - f0.x) > 4) face = f1.x > f0.x ? -1 : 1;
		const ms = 300 + 380 * size;

		busy = true;
		await done(
			bd.animate(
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
		const toZ = to.bed ? 2 * MOCHI.bedZ : floorZIndex(outlines, toBox);
		flightZ = Math.max(fromZ, toZ);
		await tick();
		const dx = ((f0.x - f1.x) / toBox.w) * 100;
		const dy = ((f0.y - f1.y) / toBox.h) * 100;
		const s = from.w / toBox.w;
		// arc peak above the higher end; leaps up (onto the bed) only clear it a little
		const above = (22 + 70 * size) * (f1.y < f0.y - 40 ? 0.35 : 1);
		const lift = ((Math.abs(f1.y - f0.y) / 2 + above) / toBox.h) * 100;
		const flight = [
			w.animate([{ transform: `translate(${dx}%, ${dy}%) scale(${s})` }, { transform: 'none' }], {
				duration: ms,
				easing: 'cubic-bezier(0.3, 0.1, 0.5, 1)'
			}),
			hp.animate(
				[
					{ transform: 'translateY(0)', easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
					{ transform: `translateY(-${lift}%)`, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
					{ transform: 'translateY(0)' }
				],
				{ duration: ms }
			),
			bd.animate(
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
		hopFrom = null;
		await done(
			bd.animate(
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

	/** Bounces of the happy dance and how long each takes. */
	const BOUNCES = 7;
	const BOUNCE_MS = 300;

	/**
	 * Tap on the room at canvas point (x, y): when it hits Mochi, Mochi bounces up and down in
	 * place for joy (with a little wiggle and happy eyes). Returns whether Mochi was hit.
	 */
	export function tapAt(x: number, y: number): boolean {
		const b = spot.box;
		const mid = hopFrom && {
			...b,
			x: (hopFrom.x + b.x) / 2,
			y: (hopFrom.y + b.y) / 2
		};
		if (![b, hopFrom, mid].some((box) => box && onMochi(box, x, y))) return false;
		if (!happy) void exclusive(dance);
		return true;
	}

	async function dance() {
		happy = true;
		if (prefersReducedMotion.current || !wrap || !hopper || !body) {
			await sleep(1400);
			happy = false;
			return;
		}
		const [w, hp, bd] = [wrap, hopper, body];
		busy = true;
		await done(
			bd.animate([{ transform: sq(1, 1) }, { transform: sq(1.18, 0.82) }], {
				duration: 120,
				easing: 'ease-out'
			})
		);
		const lift = (48 / spot.box.h) * 100;
		const total = BOUNCES * BOUNCE_MS;
		await Promise.all(
			[
				hp.animate(
					[
						{ transform: 'translateY(0)', easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
						{ transform: `translateY(-${lift}%)`, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
						{ transform: 'translateY(0)' }
					],
					{ duration: BOUNCE_MS, iterations: BOUNCES }
				),
				bd.animate(
					[
						{ transform: sq(1.18, 0.82) },
						{ transform: sq(0.86, 1.16), offset: 0.18 },
						{ transform: sq(1, 1), offset: 0.5 },
						{ transform: sq(0.94, 1.07), offset: 0.85 },
						{ transform: sq(1.18, 0.82) }
					],
					{ duration: BOUNCE_MS, iterations: BOUNCES }
				),
				// wiggle from side to side, two bounces per swing
				w.animate(
					[
						{ transform: 'rotate(0)' },
						{ transform: 'rotate(-7deg)' },
						{ transform: 'rotate(0)' },
						{ transform: 'rotate(7deg)' },
						{ transform: 'rotate(0)' }
					],
					{ duration: total / (BOUNCES / 2), iterations: BOUNCES / 2, easing: 'ease-in-out' }
				)
			].map(done)
		);
		await done(
			bd.animate(
				[
					{ transform: sq(1.18, 0.82) },
					{ transform: sq(0.95, 1.05), offset: 0.45 },
					{ transform: sq(1.02, 0.98), offset: 0.75 },
					{ transform: sq(1, 1) }
				],
				{ duration: 320, easing: 'ease-out' }
			)
		);
		busy = false;
		await sleep(250);
		happy = false;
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

	/** Waking up when the lights come on: a little stretch. */
	const wake = () =>
		exclusive(async () => {
			asleep = false;
			if (!body) return;
			const bd = body;
			busy = true;
			await done(
				bd.animate(
					[
						{ transform: sq(1, 1) },
						{ transform: sq(0.88, 1.15), offset: 0.4 },
						{ transform: sq(1.05, 0.96), offset: 0.75 },
						{ transform: sq(1, 1) }
					],
					{ duration: 560, easing: 'ease-in-out' }
				)
			);
			busy = false;
		});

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
			asleep = sleepy;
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
				if (sleepy && !bedPending) {
					// lights off: off to bed, then sleep until they come back on
					if (!asleep) {
						const bedtime = () => alive() && sleepy;
						if (bed && !sitting) {
							if (!free(at)) {
								const to = nearestFree(at, free);
								if (to) await walk(to, bedtime);
							}
							await walk(launch, bedtime);
							if (bedtime() && bed) await hop({ bed: true, at: launch }, 1);
						}
						if (bedtime()) asleep = true;
					}
					await sleep(150);
					continue;
				}
				if (asleep) {
					await wake();
					await nap(rand(600, 1400));
					continue;
				}
				if (bedPending) {
					// the bed has landed (its drop and squash take ~0.85 s): hop on
					bedPending = false;
					await sleep(1100);
					if (alive() && bed && !sitting) {
						await walk(launch, alive);
						if (alive() && bed) await hop({ bed: true, at: launch }, 1);
					}
				} else if (sitting) {
					if (Math.random() < 0.6) await hop({ bed: false, at: launch }, 0.7);
				} else if (!free(at)) {
					// too close to furniture (e.g. something new was placed here): step away
					const to = nearestFree(at, free);
					if (to) await walk(to, alive);
				} else if (bed && Math.random() < 0.5 && walkable(at, launch, free)) {
					await walk(launch, alive);
					await sleep(rand(300, 700));
					if (alive() && bed) await hop({ bed: true, at: launch }, 1);
				} else {
					await walk(
						randomFloorPoint(at, (p) => free(p) && walkable(at, p, free)),
						() => alive() && !sleepy
					);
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
			class={['body relative h-full w-full', !busy && (asleep ? 'snooze' : 'idle')]}
			style:--face={face}
		>
			<img src={spot.url} alt="" draggable="false" class="h-full w-full max-w-none" />
			{#if (blinking || happy || asleep) && eyes}
				<svg
					class="absolute inset-0 h-full w-full"
					viewBox="0 0 {eyes.w} {eyes.h}"
					preserveAspectRatio="none"
				>
					{#each eyes.eyes as e, i (i)}
						<ellipse cx={e.cx} cy={e.cy} rx={e.rx + 1.5} ry={e.ry + 1.5} fill={e.skin} />
						<path
							d={happy
								? `M${e.cx - e.rx - 0.5} ${e.cy + e.ry * 0.35} q${e.rx + 0.5} ${-e.ry * 1.1} ${2 * e.rx + 1} 0`
								: `M${e.cx - e.rx - 0.5} ${e.cy} q${e.rx + 0.5} ${e.ry * 0.8} ${2 * e.rx + 1} 0`}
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
{#if asleep && !busy}
	<!-- little z's drifting up from Mochi's head, above the night (they're light themselves) -->
	{@const b = spot.box}
	<svg
		class="zzz pointer-events-none absolute"
		style:left={pctX(b.x + b.w * 0.5)}
		style:top={pctY(b.y - b.h * 0.45)}
		style:width={pctX(b.w * 0.7)}
		style:height={pctY(b.h * 0.7)}
		viewBox="0 0 60 60"
		aria-hidden="true"
		transition:fade={{ duration: 300 }}
	>
		{#each [0, 1, 2] as i (i)}
			<text x="6" y="54" style:--i={i} font-size={13 + i * 3}>z</text>
		{/each}
	</svg>
{/if}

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
	/* asleep: slower, deeper breaths */
	.snooze {
		animation: snooze 3.8s ease-in-out infinite;
	}
	@keyframes snooze {
		50% {
			transform: scale(calc(var(--face) * 1.06), 0.93);
		}
	}
	.zzz {
		z-index: 99996;
		overflow: visible;
	}
	.zzz text {
		font-family: var(--font-heading);
		font-weight: 600;
		fill: #fffdf8;
		stroke: #3b2418;
		stroke-width: 1.6px;
		paint-order: stroke;
		opacity: 0;
		transform-box: fill-box;
		transform-origin: 50% 50%;
		animation: zzz 3s ease-out calc(var(--i) * 1s) infinite;
	}
	@keyframes zzz {
		0% {
			opacity: 0;
			transform: translate(0, 0) scale(0.6);
		}
		20% {
			opacity: 1;
		}
		70% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
			transform: translate(26px, -40px) scale(1.15);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.idle,
		.snooze {
			animation: none;
		}
		/* still z's, one above the other */
		.zzz text {
			animation: none;
			opacity: 1;
			transform: translate(calc(var(--i) * 12px), calc(var(--i) * -16px));
		}
	}
</style>

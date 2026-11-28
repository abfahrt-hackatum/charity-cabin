<script lang="ts">
	import {
		CANVAS_H,
		CANVAS_W,
		ROOM_BASE_URL,
		lightsOf,
		type Layer,
		type Light
	} from '#lib/cabin/canvas.js';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade } from 'svelte/transition';

	/**
	 * Night over the room: a light map multiplied over the scene. Deep blue darkness, lit warmly
	 * by each light (a bright core, a pool of light on the floor and a faint wide spill), with
	 * soft shadows of the furniture standing in front of a light. The fire and the candle
	 * flicker. Drawn small (the light is soft anyway) and only re-composited per frame.
	 */
	let {
		layers,
		imgs,
		duration = 700
	}: {
		layers: Layer[];
		/** The room's drawn sprites by layer id (their outlines cast the shadows). */
		imgs: Record<string, HTMLImageElement | undefined>;
		/** Fade in / out (ms). */
		duration?: number;
	} = $props();

	/** Light map resolution relative to the canvas. */
	const SCALE = 0.25;
	const W = Math.round(CANVAS_W * SCALE);
	const H = Math.round(CANVAS_H * SCALE);
	/** Darkness where no light reaches (multiplied over the room). */
	const NIGHT = 'rgb(66 70 128)';
	/** Light spills a little towards the middle of the floor. */
	const ROOM_CENTRE = { x: 918, y: 1300 };
	/** Layers from this z on stand on the floor and can cast shadows. */
	const FLOOR_Z = 10000;
	/** Warm light added on top of the darkness (additively). */
	const WARM = '190, 150, 62';

	let canvas = $state<HTMLCanvasElement>();
	const lights = $derived(lightsOf(layers));

	function glow(
		g: CanvasRenderingContext2D,
		x: number,
		y: number,
		r: number,
		stops: [number, number][]
	) {
		const grad = g.createRadialGradient(x, y, 0, x, y, r);
		for (const [at, alpha] of stops) grad.addColorStop(at, `rgba(${WARM}, ${alpha})`);
		g.fillStyle = grad;
		g.fillRect(x - r, y - r, 2 * r, 2 * r);
	}

	/** Where the light meets the floor (roughly below it, nudged towards the room). */
	const floorOf = (l: Light) => ({
		x: l.x + (ROOM_CENTRE.x - l.x) * 0.15,
		y: l.y + l.radius * 0.32
	});

	/** One light, drawn once: core, floor pool, spill, minus the shadows of the furniture. */
	function lightMap(l: Light, occluders: Layer[]): HTMLCanvasElement {
		const c = document.createElement('canvas');
		c.width = W;
		c.height = H;
		const g = c.getContext('2d');
		if (!g) return c;
		g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
		const r = l.radius;
		const floor = floorOf(l);
		// faint wide spill
		glow(g, l.x, l.y, r * 1.45, [
			[0, 0.4],
			[0.5, 0.16],
			[1, 0]
		]);
		// pool of light on the floor: an ellipse lying flat in the room's perspective
		g.save();
		g.translate(floor.x, floor.y);
		g.scale(1, 0.55);
		glow(g, 0, 0, r, [
			[0, 0.85],
			[0.45, 0.5],
			[1, 0]
		]);
		g.restore();
		// bright core around the flame or bulb
		glow(g, l.x, l.y, r * 0.5, [
			[0, 1],
			[0.4, 0.65],
			[1, 0]
		]);

		// shadows: the outline of each piece in front of the light, laid down on the floor away from it
		g.globalCompositeOperation = 'destination-out';
		g.filter = 'blur(3px)';
		for (const o of occluders) {
			const img = imgs[o.id];
			if (o.z < FLOOR_Z || o.id === l.id || !img?.naturalWidth) continue;
			const fx = o.box.x + o.box.w / 2;
			const fy = o.box.y + o.box.h;
			const dx = fx - floor.x;
			const dy = fy - floor.y;
			const dist = Math.hypot(dx, dy);
			if (dy <= 0 || dist > r * 1.3) continue;
			g.save();
			g.globalAlpha = 0.9 * (1 - dist / (r * 2));
			g.translate(fx, fy);
			g.rotate(Math.atan2(dy, dx) - Math.PI / 2);
			g.scale(1, -Math.min(0.9, 0.35 + (dist / r) * 0.6));
			g.drawImage(img, -o.box.w / 2, -o.box.h, o.box.w, o.box.h);
			g.restore();
		}
		return c;
	}

	/** Brightness and size of a light at time t (ms): the fire and candle flicker, lamps don't. */
	function flicker(l: Light, t: number, i: number): number {
		const amount = l.id === 'fireplace' ? 1 : l.id === 'candle' ? 0.6 : 0;
		if (!amount) return 1;
		const s = i * 1.7;
		return (
			1 +
			amount *
				(0.06 * Math.sin(t * 0.0093 + s) +
					0.045 * Math.sin(t * 0.0217 + 2 * s) +
					0.03 * Math.sin(t * 0.0511 + 3 * s))
		);
	}

	$effect(() => {
		const el = canvas;
		const ctx = el?.getContext('2d');
		if (!el || !ctx) return;
		const ls = lights;
		const occluders = layers;
		const sprites = occluders.map((o) => imgs[o.id]);
		const moving = !prefersReducedMotion.current;
		let stopped = false;
		let raf = 0;
		let maps: { l: Light; map: HTMLCanvasElement }[] = [];

		function draw(t: number) {
			if (!ctx) return;
			ctx.globalCompositeOperation = 'source-over';
			ctx.globalAlpha = 1;
			ctx.fillStyle = NIGHT;
			ctx.fillRect(0, 0, W, H);
			ctx.globalCompositeOperation = 'lighter';
			maps.forEach(({ l, map }, i) => {
				const f = moving ? flicker(l, t, i) : 1;
				ctx.globalAlpha = Math.min(1, f);
				// breathe around the light itself
				const cx = l.x * SCALE;
				const cy = l.y * SCALE;
				const k = 1 + (f - 1) * 0.5;
				ctx.drawImage(map, cx - cx * k, cy - cy * k, W * k, H * k);
			});
		}
		function loop(t: number) {
			if (stopped) return;
			draw(t);
			raf = requestAnimationFrame(loop);
		}

		// darkness right away; the lights once the art (for the shadows) is decoded
		draw(0);
		const decoded = sprites.map((img) => (img ? img.decode().catch(() => {}) : Promise.resolve()));
		void Promise.all(decoded).then(() => {
			if (stopped) return;
			maps = ls.map((l) => ({ l, map: lightMap(l, occluders) }));
			if (moving && maps.some((m) => m.l.id === 'fireplace' || m.l.id === 'candle'))
				raf = requestAnimationFrame(loop);
			else draw(0);
		});
		return () => {
			stopped = true;
			cancelAnimationFrame(raf);
		};
	});
</script>

<canvas
	bind:this={canvas}
	width={W}
	height={H}
	class="night pointer-events-none absolute inset-0 h-full w-full"
	style:mask-image="url({ROOM_BASE_URL})"
	style:-webkit-mask-image="url({ROOM_BASE_URL})"
	transition:fade={{ duration }}
	aria-hidden="true"
></canvas>

<style>
	.night {
		z-index: 99990;
		mix-blend-mode: multiply;
		mask-size: 100% 100%;
		-webkit-mask-size: 100% 100%;
	}
</style>

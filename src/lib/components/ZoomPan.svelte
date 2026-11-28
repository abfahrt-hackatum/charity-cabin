<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import { CANVAS_H, CANVAS_W, type Box } from '#lib/cabin/canvas.js';
	import {
		MAX_ZOOM,
		clampView,
		centerOn,
		fitScale,
		focusBox,
		zoomAt,
		type View
	} from '#lib/zoom.js';

	let {
		room,
		initialZoom = 1,
		focus,
		onfocused,
		ontap,
		children
	}: {
		/** Canvas area that must stay on screen; fitted at zoom level 1. */
		room: Box;
		/** Zoom level to start at (1 = whole room visible). */
		initialZoom?: number;
		/** When set, the view glides to this box once (e.g. a newly bought item). */
		focus?: Box | null;
		/** Called when the glide to `focus` has landed (right away with reduced motion). */
		onfocused?: () => void;
		/** Single tap/click (not a drag or double-tap), in canvas coordinates. */
		ontap?: (x: number, y: number) => void;
		children: Snippet;
	} = $props();

	let vp = $state({ w: 0, h: 0 });
	let view = $state<View>({ k: 0, x: 0, y: 0 });
	/** Running glide: its duration in ms (0 = none). */
	let animate = $state(0);
	let glideTimer: ReturnType<typeof setTimeout> | undefined;
	let focused: Box | null | undefined = null;

	const minK = $derived(fitScale(room, vp));
	const maxK = $derived(minK * MAX_ZOOM);
	const clamp = (v: View) => clampView(v, room, vp, minK, maxK);

	// fit on first layout and keep the view valid on resize
	$effect(() => {
		if (!vp.w || !vp.h || !minK) return;
		// only re-run on viewport/room changes, not on every view update
		untrack(() => {
			view = view.k === 0 ? clamp(centerOn(room, vp, minK * initialZoom)) : clamp(view);
		});
	});

	$effect(() => {
		if (!focus || focus === focused || !vp.w) return;
		focused = focus;
		const target = untrack(() => clamp(focusBox(focus, vp, minK, maxK)));
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// the caller waits until the room is drawn, so the glide starts on a quiet frame
		glide(target, reduce ? 0 : FOCUS_MS, onfocused);
	});

	/** Double-tap / keys: quick. Gliding to a new item: slower, like a camera move. */
	const TAP_MS = 450;
	const FOCUS_MS = 1100;

	let glideDone: (() => void) | undefined;

	function glide(target: View, ms = TAP_MS, done?: () => void) {
		stopGlide();
		animate = ms;
		view = target;
		glideDone = done;
		glideTimer = setTimeout(stopGlide, ms);
	}

	/** Ends a glide (also when a finger or the wheel takes over); its `done` still runs. */
	function stopGlide() {
		clearTimeout(glideTimer);
		animate = 0;
		const done = glideDone;
		glideDone = undefined;
		done?.();
	}

	// ---- pointer handling: drag to pan, pinch to zoom, double-tap to toggle zoom ----
	// plain bookkeeping, not reactive state
	const pointers: Record<number, { x: number; y: number }> = {};
	const count = () => Object.keys(pointers).length;
	let lastTap = { t: 0, x: 0, y: 0 };
	let tapTimer: ReturnType<typeof setTimeout> | undefined;
	const DOUBLE_TAP_MS = 280;
	let moved = false;
	let el: HTMLDivElement;

	const local = (e: PointerEvent | WheelEvent) => {
		const r = el.getBoundingClientRect();
		return { x: e.clientX - r.left, y: e.clientY - r.top };
	};

	function onpointerdown(e: PointerEvent) {
		// let buttons inside the scene (upgrade badges) receive normal clicks
		if (e.target instanceof Element && e.target.closest('button')) return;
		el.setPointerCapture(e.pointerId);
		pointers[e.pointerId] = local(e);
		moved = false;
		stopGlide();
	}

	function onpointermove(e: PointerEvent) {
		const prev = pointers[e.pointerId];
		if (!prev) return;
		const p = local(e);
		if (count() === 1) {
			if (Math.hypot(p.x - prev.x, p.y - prev.y) > 2) moved = true;
			view = clamp({ ...view, x: view.x + p.x - prev.x, y: view.y + p.y - prev.y });
		} else if (count() === 2) {
			const entries = Object.entries(pointers);
			const [a, b] = entries.map(([id, q]) => (Number(id) === e.pointerId ? p : q));
			const [a0, b0] = entries.map(([, q]) => q);
			const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y);
			const d1 = Math.hypot(a.x - b.x, a.y - b.y);
			const mid0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
			const mid1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
			let v = zoomAt(view, d0 > 0 ? d1 / d0 : 1, mid0.x, mid0.y);
			v = { ...v, x: v.x + mid1.x - mid0.x, y: v.y + mid1.y - mid0.y };
			view = clamp(v);
			moved = true;
		}
		pointers[e.pointerId] = p;
	}

	function onpointerup(e: PointerEvent) {
		const p = pointers[e.pointerId];
		delete pointers[e.pointerId];
		if (!p || moved || count() > 0) return;
		const now = performance.now();
		if (now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30) {
			clearTimeout(tapTimer);
			const zoomedIn = view.k > minK * 1.3;
			glide(clamp(zoomedIn ? centerOn(room, vp, minK) : zoomAt(view, 2.5, p.x, p.y)));
			lastTap = { t: 0, x: 0, y: 0 };
		} else {
			lastTap = { t: now, ...p };
			// wait to see whether this becomes a double-tap
			const cx = (p.x - view.x) / view.k;
			const cy = (p.y - view.y) / view.k;
			clearTimeout(tapTimer);
			tapTimer = setTimeout(() => ontap?.(cx, cy), DOUBLE_TAP_MS);
		}
	}

	function onwheel(e: WheelEvent) {
		e.preventDefault();
		const p = local(e);
		stopGlide();
		view = clamp(zoomAt(view, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), p.x, p.y));
	}

	function onkeydown(e: KeyboardEvent) {
		const c = { x: vp.w / 2, y: vp.h / 2 };
		const step = 60;
		const moves: Record<string, () => View> = {
			'+': () => zoomAt(view, 1.3, c.x, c.y),
			'=': () => zoomAt(view, 1.3, c.x, c.y),
			'-': () => zoomAt(view, 1 / 1.3, c.x, c.y),
			'0': () => centerOn(room, vp, minK),
			ArrowLeft: () => ({ ...view, x: view.x + step }),
			ArrowRight: () => ({ ...view, x: view.x - step }),
			ArrowUp: () => ({ ...view, y: view.y + step }),
			ArrowDown: () => ({ ...view, y: view.y - step })
		};
		const move = moves[e.key];
		if (!move) return;
		e.preventDefault();
		glide(clamp(move()));
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	bind:this={el}
	bind:clientWidth={vp.w}
	bind:clientHeight={vp.h}
	class="relative h-full w-full touch-none overflow-hidden outline-none select-none"
	role="application"
	aria-label="Your cabin. Drag to look around, pinch or use plus and minus to zoom."
	tabindex="0"
	{onpointerdown}
	{onpointermove}
	{onpointerup}
	onpointercancel={onpointerup}
	{onwheel}
	{onkeydown}
>
	<div
		class={['absolute top-0 left-0 origin-top-left will-change-transform', animate && 'glide']}
		style:--glide-ms="{animate}ms"
		data-gliding={animate ? '' : undefined}
		style:width="{CANVAS_W}px"
		style:height="{CANVAS_H}px"
		style:transform="translate({view.x}px, {view.y}px) scale({view.k})"
		style:--zoom={view.k || 1}
		style:visibility={view.k ? 'visible' : 'hidden'}
	>
		{@render children()}
	</div>
</div>

<style>
	/* ease in and out like a camera: no jolt when it starts, a long soft landing */
	.glide {
		transition: transform var(--glide-ms) cubic-bezier(0.45, 0, 0.15, 1);
	}
	@media (prefers-reduced-motion: reduce) {
		.glide {
			transition: none;
		}
	}
</style>

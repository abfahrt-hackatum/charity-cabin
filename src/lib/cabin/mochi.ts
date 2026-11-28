/**
 * Mochi wanders around the room: small squishy hops across the open floor and, when there is a
 * bed, the occasional leap onto it and back down. Positions are Mochi's foot point (bottom
 * centre of the sprite) in canvas px.
 */
import { MOCHI } from './art.js';
import { BED_ID, mochiOnBed, type Box, type Layer } from './canvas.js';

export type Point = { x: number; y: number };

/**
 * Floor Mochi may stand on: the room's floor diamond, inset from the walls and the front edges
 * (convex, clockwise on screen). Furniture is kept clear of separately (`clearOf`).
 */
export const WANDER_AREA: Point[] = [
	{ x: 918, y: 941 },
	{ x: 1629, y: 1300 },
	{ x: 918, y: 1661 },
	{ x: 206, y: 1300 }
];
/** Fallback take-off spot for the bed (in front of its long side), before outlines are known. */
export const BED_LAUNCH: Point = { x: 1370, y: 1388 };
/** Half the width of Mochi's body on the floor, canvas px. */
const BODY_HALF = 50;
/** Distance Mochi keeps from furniture: in front of it (depth) and to its sides, canvas px. */
export const GAP = 30;
export const SIDE_GAP = 20;
/** Where Mochi sits without a bed (the art pack's floor spot). */
export const FLOOR_HOME: Point = footOf(MOCHI.floor.box);
/** Canvas px per walking hop. */
export const HOP_STEP = 70;
/** Layers from this z on stand on the floor (walls and rugs lie below, see suggestedZ). */
export const FLOOR_Z = 10000;

/**
 * Where a standing item meets the floor at the front: per sprite column, the lowest visible
 * pixel (`bottom`, sprite px, -1 for an empty column) of a sprite `nw` × `nh` drawn at `box`.
 * Without `bottom` (art not loaded yet) the whole box counts.
 */
export type Outline = { box: Box; nw?: number; nh?: number; bottom?: ArrayLike<number> };

/** Lowest visible row per column of RGBA pixel data (`data` as from getImageData). */
export function bottomRows(data: ArrayLike<number>, w: number, h: number, alpha = 40): number[] {
	const out: number[] = [];
	for (let x = 0; x < w; x++) {
		let y = h - 1;
		while (y >= 0 && data[(y * w + x) * 4 + 3] <= alpha) y--;
		out.push(y);
	}
	return out;
}

/**
 * Whether Mochi standing at `foot` keeps a realistic distance to the furniture: wherever its
 * body (plus SIDE_GAP) is level with an item, its feet are at least GAP in front of the item's
 * front edge. So it never stands in or behind furniture, nor right against it.
 */
export function clearOf(foot: Point, outlines: Outline[]): boolean {
	const x0 = foot.x - BODY_HALF - SIDE_GAP;
	const x1 = foot.x + BODY_HALF + SIDE_GAP;
	return outlines.every((o) => {
		const edge = frontEdge(o, x0, x1);
		return edge == null || foot.y >= edge + GAP;
	});
}

/**
 * Lowest point (canvas y) where the item meets the floor between canvas columns x0 and x1, or
 * null when it has nothing there. Without the art's outline the box bottom counts.
 */
export function frontEdge({ box, nw, nh, bottom }: Outline, x0: number, x1: number) {
	const from = Math.max(Math.ceil(x0), Math.ceil(box.x));
	const to = Math.min(x1, box.x + box.w);
	if (from >= to) return null;
	if (!bottom || !nw || !nh) return box.y + box.h;
	let edge: number | null = null;
	for (let x = from; x < to; x++) {
		const row = bottom[Math.min(nw - 1, Math.floor(((x - box.x) * nw) / box.w))];
		if (row >= 0) edge = Math.max(edge ?? -Infinity, box.y + ((row + 1) * box.h) / nh);
	}
	return edge;
}

/** Points of the wander area on a grid (`step` canvas px), to search for free spots. */
export const FLOOR_GRID: Point[] = (() => {
	const pts: Point[] = [];
	for (let y = 900; y <= 1700; y += 16)
		for (let x = 200; x <= 1640; x += 16) if (inside(WANDER_AREA, { x, y })) pts.push({ x, y });
	return pts;
})();

/** The free grid point nearest to `target`, or null when none is free. */
export function nearestFree(target: Point, free: (p: Point) => boolean): Point | null {
	let best: Point | null = null;
	let d = Infinity;
	for (const p of FLOOR_GRID) {
		const dp = (p.x - target.x) ** 2 + (p.y - target.y) ** 2;
		if (dp < d && free(p)) {
			best = p;
			d = dp;
		}
	}
	return best;
}

/** Whether every stop of the walk from `from` to `to` is free. */
export function walkable(from: Point, to: Point, free: (p: Point) => boolean): boolean {
	return hops(from, to).every(free);
}

export function footOf(b: Box): Point {
	return { x: b.x + b.w / 2, y: b.y + b.h };
}

/** Sprite box for Mochi standing on the floor at `foot`. */
export function floorBox(foot: Point): Box {
	const { w, h } = MOCHI.floor.box;
	return { x: foot.x - w / 2, y: foot.y - h, w, h };
}

/** Mochi's spot on the bed (by bed level), or null without a bed. */
export function bedSpot(layers: Pick<Layer, 'id' | 'upgrade'>[]) {
	const bed = layers.find((l) => l.id === BED_ID);
	if (!bed) return null;
	return mochiOnBed(bed.upgrade?.level ?? 1);
}

/** Whether `p` lies inside the convex polygon `poly`. */
export function inside(poly: Point[], p: Point): boolean {
	let sign = 0;
	for (let i = 0; i < poly.length; i++) {
		const a = poly[i];
		const b = poly[(i + 1) % poly.length];
		const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
		if (cross === 0) continue;
		if (sign === 0) sign = Math.sign(cross);
		else if (Math.sign(cross) !== sign) return false;
	}
	return true;
}

/**
 * A random point of the wander area that `accept` allows (e.g. free and reachable), at least
 * `minDist` from `from` when possible; `from` itself when none is found.
 */
export function randomFloorPoint(
	from: Point,
	accept: (p: Point) => boolean = () => true,
	minDist = 120,
	rand = Math.random
): Point {
	const xs = WANDER_AREA.map((p) => p.x);
	const ys = WANDER_AREA.map((p) => p.y);
	const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
	let best: Point = from;
	for (let i = 0; i < 60; i++) {
		const p = { x: x0 + rand() * (x1 - x0), y: y0 + rand() * (y1 - y0) };
		if (!inside(WANDER_AREA, p) || !accept(p)) continue;
		best = p;
		if (Math.hypot(p.x - from.x, p.y - from.y) >= minDist) break;
	}
	return best;
}

/** Stops of a walk from `from` to `to` in hops of about HOP_STEP (the last one is `to`). */
export function hops(from: Point, to: Point, step = HOP_STEP): Point[] {
	const n = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / step));
	return Array.from({ length: n }, (_, i) => ({
		x: from.x + ((to.x - from.x) * (i + 1)) / n,
		y: from.y + ((to.y - from.y) * (i + 1)) / n
	}));
}

/**
 * Stacking order (CSS z-index; item layers use 2 × z) for Mochi on the floor at `box`: just
 * behind the nearest standing item that is in front of Mochi (where Mochi's sprite overlaps
 * it, the item meets the floor lower on screen than Mochi's feet), otherwise in front of
 * everything.
 */
export function floorZIndex(layers: (Outline & { z: number })[], box: Box): number {
	const foot = box.y + box.h;
	const front = layers.filter((l) => {
		if (l.z < FLOOR_Z) return false;
		const edge = frontEdge(l, box.x, box.x + box.w);
		return edge != null && edge > foot;
	});
	if (front.length) return 2 * Math.min(...front.map((l) => l.z)) - 1;
	return 2 * Math.max(MOCHI.floorZ, ...layers.map((l) => l.z)) + 1;
}

/** An eye of a Mochi sprite (sprite px): where to draw the closed lid, and the skin around it. */
export type Eye = { cx: number; cy: number; rx: number; ry: number; skin: string };
/**
 * Mochi's eyes per sprite (measured from static/cabin/mochi/*.webp), so it can blink: a lid in
 * the skin colour covers the eye and a short dark curve draws it closed.
 */
export const MOCHI_EYES: Record<string, { w: number; h: number; eyes: Eye[] }> = {
	'/cabin/mochi/level_2.webp': {
		w: 138,
		h: 133,
		eyes: [
			{ cx: 36, cy: 38.5, rx: 4, ry: 5, skin: '#f9c1a0' },
			{ cx: 75.5, cy: 49.5, rx: 5, ry: 5, skin: '#f9c09e' }
		]
	},
	'/cabin/mochi/level_3.webp': {
		w: 104,
		h: 100,
		eyes: [
			{ cx: 27.5, cy: 29, rx: 3, ry: 3.5, skin: '#f9c0a0' },
			{ cx: 56.5, cy: 37.5, rx: 4, ry: 4, skin: '#fbc09e' }
		]
	}
};

/** Whether canvas point (x, y) is on Mochi drawn at `box` (its round body, not the corners). */
export function onMochi(box: Box, x: number, y: number): boolean {
	const cx = box.x + box.w / 2;
	const cy = box.y + box.h * 0.55;
	return ((x - cx) / (box.w * 0.46)) ** 2 + ((y - cy) / (box.h * 0.46)) ** 2 <= 1;
}

/**
 * Mochi wanders around the room: small squishy hops across the open floor and, when there is a
 * bed, the occasional leap onto it and back down. Positions are Mochi's foot point (bottom
 * centre of the sprite) in canvas px.
 */
import { MOCHI } from './art.js';
import { BED_ID, type Box, type Layer } from './canvas.js';

export type Point = { x: number; y: number };

/**
 * Open floor Mochi wanders on: in front of the bed, right of the desk and the plant. It stays
 * clear of the furniture at every level (convex, clockwise on screen).
 */
export const WANDER_AREA: Point[] = [
	{ x: 1060, y: 1410 },
	{ x: 1540, y: 1344 },
	{ x: 1200, y: 1570 },
	{ x: 1090, y: 1520 }
];
/** Floor spot in front of the bed's long side, where Mochi takes off for the bed. */
export const BED_LAUNCH: Point = { x: 1370, y: 1388 };
/** Where Mochi sits without a bed (the art pack's floor spot). */
export const FLOOR_HOME: Point = footOf(MOCHI.floor.box);
/** Canvas px per walking hop. */
export const HOP_STEP = 70;
/** Layers from this z on stand on the floor (walls and rugs lie below, see suggestedZ). */
const FLOOR_Z = 10000;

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
	return MOCHI.bed[bed.upgrade?.level ?? 1] ?? MOCHI.bed[1];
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

/** A random point of the wander area, at least `minDist` from `from` when possible. */
export function randomFloorPoint(from: Point, minDist = 120, rand = Math.random): Point {
	const xs = WANDER_AREA.map((p) => p.x);
	const ys = WANDER_AREA.map((p) => p.y);
	const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
	let best: Point = from;
	for (let i = 0; i < 40; i++) {
		const p = { x: x0 + rand() * (x1 - x0), y: y0 + rand() * (y1 - y0) };
		if (!inside(WANDER_AREA, p)) continue;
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
 * behind the nearest standing item that is in front of Mochi (its foot is lower on screen),
 * otherwise in front of everything.
 */
export function floorZIndex(layers: Pick<Layer, 'z' | 'box'>[], box: Box): number {
	const foot = box.y + box.h;
	const front = layers.filter(
		(l) =>
			l.z >= FLOOR_Z &&
			l.box.x < box.x + box.w &&
			l.box.x + l.box.w > box.x &&
			l.box.y + l.box.h > foot
	);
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

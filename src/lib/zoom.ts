// Pure math for the zoomable room. A view maps canvas coordinates to screen pixels:
//   screenX = view.x + canvasX * view.k
import type { Box } from './cabin/canvas';

export type View = { k: number; x: number; y: number };
export type Viewport = { w: number; h: number };

export const MAX_ZOOM = 4;

/** Scale at which `box` fits the viewport (with a small margin). This is zoom level 1. */
export function fitScale(box: Box, vp: Viewport, margin = 0.96): number {
	return Math.min(vp.w / box.w, vp.h / box.h) * margin;
}

/** View that centers `box` at scale k. */
export function centerOn(box: Box, vp: Viewport, k: number): View {
	return {
		k,
		x: vp.w / 2 - (box.x + box.w / 2) * k,
		y: vp.h / 2 - (box.y + box.h / 2) * k
	};
}

/**
 * Keeps the room on screen: along each axis the room is centered when it is smaller than the
 * viewport, otherwise its edges may not move inside the viewport.
 */
export function clampView(view: View, room: Box, vp: Viewport, minK: number, maxK: number): View {
	const k = Math.min(maxK, Math.max(minK, view.k));
	const axis = (offset: number, start: number, size: number, vpSize: number) => {
		const len = size * k;
		if (len <= vpSize) return vpSize / 2 - (start + size / 2) * k;
		const min = vpSize - (start + size) * k; // right/bottom edge at viewport edge
		const max = 0 - start * k; // left/top edge at viewport edge
		return Math.min(max, Math.max(min, offset)) + 0;
	};
	return { k, x: axis(view.x, room.x, room.w, vp.w), y: axis(view.y, room.y, room.h, vp.h) };
}

/** Zooms by `factor` keeping the canvas point under the screen point (px, py) in place. */
export function zoomAt(view: View, factor: number, px: number, py: number): View {
	const k = view.k * factor;
	const cx = (px - view.x) / view.k;
	const cy = (py - view.y) / view.k;
	return { k, x: px - cx * k, y: py - cy * k };
}

/** View that shows `box` comfortably large (for highlighting an item). */
export function focusBox(box: Box, vp: Viewport, minK: number, maxK: number): View {
	const k = Math.min(maxK, Math.max(minK, Math.min(vp.w / (box.w * 3), vp.h / (box.h * 3))));
	return centerOn(box, vp, k);
}

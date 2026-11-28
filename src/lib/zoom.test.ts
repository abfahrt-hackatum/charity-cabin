import { describe, expect, it } from 'vitest';
import { centerOn, clampView, fitScale, focusBox, zoomAt } from './zoom';

const room = { x: 0, y: 0, w: 1000, h: 1000 };
const vp = { w: 500, h: 800 };

describe('zoom', () => {
	it('fits the room into the viewport', () => {
		expect(fitScale(room, vp, 1)).toBe(0.5);
	});
	it('centers a box', () => {
		expect(centerOn(room, vp, 0.5)).toEqual({ k: 0.5, x: 0, y: 150 });
	});
	it('keeps the point under the cursor fixed', () => {
		const v = zoomAt({ k: 1, x: 10, y: 20 }, 2, 110, 220);
		// canvas point (100, 200) stays at (110, 220)
		expect(v.x + 100 * v.k).toBe(110);
		expect(v.y + 200 * v.k).toBe(220);
	});
	it('clamps scale and pan', () => {
		const v = clampView({ k: 10, x: 400, y: 400 }, room, vp, 0.5, 2);
		expect(v.k).toBe(2);
		expect(v.x).toBe(0); // left edge may not move right of the viewport edge
		expect(v.y).toBe(0);
		const far = clampView({ k: 2, x: -5000, y: -5000 }, room, vp, 0.5, 2);
		expect(far.x).toBe(500 - 2000);
		expect(far.y).toBe(800 - 2000);
	});
	it('centers along an axis when the room is smaller than the viewport', () => {
		expect(clampView({ k: 0.5, x: 123, y: 0 }, room, vp, 0.5, 2).y).toBe(150);
	});
	it('zooms in on a box within limits', () => {
		const v = focusBox({ x: 400, y: 400, w: 100, h: 100 }, vp, 0.5, 4);
		expect(v.k).toBeCloseTo(500 / 300);
		expect(v.x + 450 * v.k).toBeCloseTo(250);
	});
});

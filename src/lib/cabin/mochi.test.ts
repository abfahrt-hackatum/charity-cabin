import { describe, expect, it } from 'vitest';
import { MOCHI } from './art.js';
import {
	BED_LAUNCH,
	FLOOR_HOME,
	WANDER_AREA,
	bedSpot,
	floorBox,
	floorZIndex,
	footOf,
	hops,
	inside,
	clearOf,
	bottomRows,
	nearestFree,
	walkable,
	GAP,
	onMochi,
	randomFloorPoint
} from './mochi.js';

describe('Mochi wandering', () => {
	it('starts and takes off for the bed inside the wander area', () => {
		expect(inside(WANDER_AREA, FLOOR_HOME)).toBe(true);
		expect(inside(WANDER_AREA, BED_LAUNCH)).toBe(true);
		expect(floorBox(FLOOR_HOME)).toEqual(MOCHI.floor.box);
	});
	it('picks random spots inside the area', () => {
		let seed = 1;
		const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
		for (let i = 0; i < 50; i++)
			expect(inside(WANDER_AREA, randomFloorPoint(FLOOR_HOME, undefined, 120, rand))).toBe(true);
		expect(inside(WANDER_AREA, { x: 0, y: 0 })).toBe(false);
	});
	it('walks in short hops that end at the target', () => {
		const stops = hops({ x: 0, y: 0 }, { x: 300, y: 0 }, 70);
		expect(stops).toHaveLength(4);
		expect(stops.at(-1)).toEqual({ x: 300, y: 0 });
		expect(hops({ x: 0, y: 0 }, { x: 10, y: 0 })).toEqual([{ x: 10, y: 0 }]);
	});
	it('sits on the bed by bed level', () => {
		expect(bedSpot([])).toBeNull();
		expect(bedSpot([{ id: 'bed' }])).toEqual(MOCHI.bed[1]);
		expect(bedSpot([{ id: 'bed', upgrade: { level: 3, maxLevel: 3, next: null } }])?.box.w).toBe(
			MOCHI.floor.box.w
		);
		expect(footOf(MOCHI.bed[1].box).y).toBeLessThan(BED_LAUNCH.y);
	});
	it('stacks behind items standing in front of it and in front of the others', () => {
		const at = floorBox({ x: 500, y: 1000 });
		const behind = { z: 10400, box: { x: 450, y: 700, w: 200, h: 250 } };
		const front = { z: 10700, box: { x: 450, y: 900, w: 200, h: 200 } };
		const rug = { z: 5000, box: { x: 0, y: 0, w: 2000, h: 2000 } };
		expect(floorZIndex([behind, front, rug], at)).toBe(2 * 10700 - 1);
		expect(floorZIndex([behind, rug], at)).toBeGreaterThan(2 * 10400);
	});
	it('is hit on its round body, not in the empty corners of its sprite', () => {
		const b = { x: 100, y: 100, w: 100, h: 100 };
		expect(onMochi(b, 150, 155)).toBe(true);
		expect(onMochi(b, 102, 102)).toBe(false);
		expect(onMochi(b, 300, 155)).toBe(false);
	});
	it('keeps a realistic distance to furniture, by its outline', () => {
		// a 100 × 100 item whose visible part ends 20 px above its box bottom
		const data = new Uint8ClampedArray(10 * 10 * 4);
		for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) data[(y * 10 + x) * 4 + 3] = 255;
		const bottom = bottomRows(data, 10, 10);
		expect(bottom[0]).toBe(7);
		const item = { box: { x: 500, y: 900, w: 100, h: 100 }, nw: 10, nh: 10, bottom };
		const front = 900 + 80;
		expect(clearOf({ x: 550, y: front + GAP + 1 }, [item])).toBe(true);
		expect(clearOf({ x: 550, y: front + 5 }, [item])).toBe(false);
		expect(clearOf({ x: 550, y: 850 }, [item])).toBe(false);
		expect(clearOf({ x: 900, y: 950 }, [item])).toBe(true);
		// without the art yet, the whole box counts
		expect(clearOf({ x: 550, y: front + GAP + 1 }, [{ box: item.box }])).toBe(false);
	});
	it('finds the nearest free spot and only walks where it is free', () => {
		const item = { box: { x: 800, y: 1100, w: 300, h: 250 } };
		const free = (p: { x: number; y: number }) => inside(WANDER_AREA, p) && clearOf(p, [item]);
		const spot = nearestFree({ x: 950, y: 1300 }, free);
		expect(spot && free(spot)).toBe(true);
		expect(walkable({ x: 950, y: 1500 }, { x: 950, y: 1000 }, free)).toBe(false);
		expect(walkable({ x: 700, y: 1450 }, { x: 1200, y: 1450 }, free)).toBe(true);
	});
});

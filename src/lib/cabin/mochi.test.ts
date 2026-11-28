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
			expect(inside(WANDER_AREA, randomFloorPoint(FLOOR_HOME, 120, rand))).toBe(true);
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
});

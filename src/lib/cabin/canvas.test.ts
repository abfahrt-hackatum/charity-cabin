import { describe, expect, it } from 'vitest';
import { MOCHI } from './art.js';
import { mochiLayer, spriteAt, type Sprite } from './canvas.js';

const sprites: Sprite[] = [
	{
		level: 1,
		url: '/a/1.webp',
		x: 10,
		y: 20,
		w: 30,
		h: 40,
		offsets: { '1': [0, 0], '2': [5, -7] }
	},
	{ level: 2, url: '/a/2.webp', x: 12, y: 18, w: 34, h: 44, offsets: null }
];

describe('spriteAt', () => {
	it('uses the highest sprite up to the level', () => {
		expect(spriteAt(sprites, 1)?.url).toBe('/a/1.webp');
		expect(spriteAt(sprites, 2)?.box).toEqual({ x: 12, y: 18, w: 34, h: 44 });
		expect(spriteAt(sprites, 3)?.url).toBe('/a/2.webp');
		expect(spriteAt([], 1)).toBeNull();
	});
	it('moves a prop onto its parent at the parent level', () => {
		expect(spriteAt(sprites, 1, 2)?.box).toEqual({ x: 15, y: 13, w: 30, h: 40 });
		expect(spriteAt(sprites, 1, 1)?.box).toEqual({ x: 10, y: 20, w: 30, h: 40 });
		// no shift known for that parent level
		expect(spriteAt(sprites, 1, 3)?.box).toEqual({ x: 10, y: 20, w: 30, h: 40 });
	});
});

describe('mochiLayer', () => {
	it('sits on the bed at its level, or on the floor without one', () => {
		expect(mochiLayer([]).box).toEqual(MOCHI.floor.box);
		expect(mochiLayer([{ id: 'bed' }]).box).toEqual(MOCHI.bed[1].box);
		const bed3 = { id: 'bed', upgrade: { level: 3, maxLevel: 3, next: null } };
		expect(mochiLayer([bed3]).box).toEqual(MOCHI.bed[3].box);
		expect(mochiLayer([bed3]).z).toBe(MOCHI.bedZ);
	});
});

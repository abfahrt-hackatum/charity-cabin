import { describe, expect, it } from 'vitest';
import { MOCHI, LIGHTS } from './art.js';
import { mochiLayer, spriteAt, type Sprite, lightsOf } from './canvas.js';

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
		// same size on every bed, feet where the art pack puts them
		const bed3 = { id: 'bed', upgrade: { level: 3, maxLevel: 3, next: null } };
		const b3 = mochiLayer([bed3]).box;
		const art = MOCHI.bed[3].box;
		expect([b3.w, b3.h]).toEqual([MOCHI.floor.box.w, MOCHI.floor.box.h]);
		expect([b3.x + b3.w / 2, b3.y + b3.h]).toEqual([art.x + art.w / 2, art.y + art.h]);
		expect(mochiLayer([bed3]).z).toBe(MOCHI.bedZ);
	});
});

describe('lightsOf', () => {
	it('puts the light of each light-giving item on its current art', () => {
		const box = { x: 100, y: 200, w: 400, h: 500 };
		const fire3 = { id: 'fireplace', box, upgrade: { level: 3, maxLevel: 3, next: null } };
		const [l] = lightsOf([fire3, { id: 'bed', box }]);
		expect(l).toEqual({
			id: 'fireplace',
			x: 100 + LIGHTS.fireplace.at[3][0],
			y: 200 + LIGHTS.fireplace.at[3][1],
			radius: LIGHTS.fireplace.radius
		});
		expect(lightsOf([{ id: 'candle', box }])[0].x).toBe(100 + LIGHTS.candle.at[1][0]);
	});
});

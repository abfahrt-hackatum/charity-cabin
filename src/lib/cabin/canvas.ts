/**
 * The cabin is a stack of sprites on a CANVAS_W × CANVAS_H canvas: the room base (floor and walls),
 * every owned item at its own placement and Mochi. Items may overlap and are ordered by their `z`
 * (higher = in front). Art comes from art/cozy-room via scripts/import-art.py; see
 * static/cabin/README.md.
 */
import { CANVAS_H, CANVAS_W, LIGHTS, MOCHI, PLATTER, ROOM_BASE_URL, ROOM_BOX } from './art.js';

export { CANVAS_H, CANVAS_W, PLATTER, ROOM_BASE_URL, ROOM_BOX };

export type Box = { x: number; y: number; w: number; h: number };
/** One drawn item layer in the room. */
export type Layer = {
	id: string;
	url: string;
	name: string;
	z: number;
	/** Where the sprite is drawn on the canvas (it fills this box). */
	box: Box;
	/** Owned items in the user's room: level and next upgrade. */
	upgrade?: import('#lib/domain.js').UpgradeState;
	/** NGO loyalty items: where it comes from and what unlocked it. */
	exclusive?: { ngoName: string; color: string; logoUrl: string | null; requiredMonths: number };
	/** The record player: the vinyl lying on it, drawn on its platter. */
	vinyl?: VinylArt | null;
};
/** A one-off room animation: an item was just placed, or upgraded (from its previous art). */
export type RoomFx =
	| { id: string; kind: 'place' }
	| { id: string; kind: 'upgrade'; from: { url: string; box: Box }; level: number };

/** What a branded vinyl looks like: the NGO's colour and logo on the label. */
export type VinylArt = {
	id: string;
	title: string;
	ngoName: string;
	color: string;
	logoUrl: string | null;
};

/** Item that plays vinyls (tapping it leads to the record player page). */
export const RECORD_PLAYER_ID = 'record-player';
export type ItemKind = 'wall' | 'rug' | 'floor';
export const ITEM_KINDS: { id: ItemKind; label: string }[] = [
	{ id: 'wall', label: 'Hangs on the wall' },
	{ id: 'rug', label: 'Lies flat on the floor (rug)' },
	{ id: 'floor', label: 'Stands on the floor' }
];
export const isItemKind = (v: unknown): v is ItemKind =>
	v === 'wall' || v === 'rug' || v === 'floor';

const Z_BASE: Record<ItemKind, number> = { wall: 0, rug: 5000, floor: 10000 };

/**
 * Suggested layer order: wall items behind rugs behind standing items, and within a kind, items
 * lower on screen (closer to the viewer) in front.
 */
export function suggestedZ(kind: ItemKind, box: Box): number {
	return Z_BASE[kind] + Math.round(box.y + box.h);
}

/** One level of an item's art: the sprite and where it is drawn (see the item_sprite table). */
export type Sprite = {
	level: number;
	url: string;
	x: number;
	y: number;
	w: number;
	h: number;
	/** Items on a parent: shift per parent level, so it stays on the parent's surface. */
	offsets?: Record<string, [number, number]> | null;
};

/**
 * Art for an item at a level (the highest sprite up to that level) and its box, shifted onto its
 * parent's surface when the parent is at `parentLevel`.
 */
export function spriteAt(
	sprites: Sprite[],
	level: number,
	parentLevel?: number | null
): { url: string; box: Box } | null {
	const s = sprites.filter((x) => x.level <= level).sort((a, b) => b.level - a.level)[0];
	if (!s) return null;
	const [dx, dy] = (parentLevel != null && s.offsets?.[String(parentLevel)]) || [0, 0];
	return { url: s.url, box: { x: s.x + dx, y: s.y + dy, w: s.w, h: s.h } };
}

/** Mochi (the plush) sits on the bed when there is one, otherwise on the floor. */
export const MOCHI_ID = '__mochi';
export const BED_ID = 'bed';
export function mochiLayer(layers: Pick<Layer, 'id' | 'upgrade'>[]): Layer {
	const bed = layers.find((l) => l.id === BED_ID);
	const spot = bed ? mochiOnBed(bed.upgrade?.level ?? 1) : MOCHI.floor;
	return {
		id: MOCHI_ID,
		name: 'Mochi',
		url: spot.url,
		box: spot.box,
		z: bed ? MOCHI.bedZ : MOCHI.floorZ
	};
}

/**
 * Mochi's spot on the bed at a bed level. The art pack draws it smaller on some beds; Mochi
 * keeps its floor size (and art), standing where the pack puts its feet.
 */
export function mochiOnBed(level: number): { url: string; box: Box } {
	const b = (MOCHI.bed[level] ?? MOCHI.bed[1]).box;
	const { w, h } = MOCHI.floor.box;
	return { url: MOCHI.floor.url, box: { x: b.x + b.w / 2 - w / 2, y: b.y + b.h - h, w, h } };
}

/**
 * The room's light switch: on the left wall above the record player, beside the fireplace
 * (clear of it at every level). Canvas px of the plate before it is slanted onto the wall.
 */
export const LIGHT_SWITCH: Box = { x: 126, y: 971, w: 38, h: 58 };
/** Slant of the left wall: its horizontal lines rise to the right by half a pixel per pixel. */
export const LEFT_WALL_SKEW = -Math.atan(0.5);

/** A light in the room at night (canvas px): the fireplace, a lamp or a candle. */
export type Light = { id: string; x: number; y: number; radius: number };

/** The lights of the items in the room, at each item's current art (level and placement). */
export function lightsOf(layers: Pick<Layer, 'id' | 'box' | 'upgrade'>[]): Light[] {
	return layers.flatMap((l) => {
		const light = LIGHTS[l.id];
		if (!light) return [];
		const [dx, dy] = light.at[l.upgrade?.level ?? 1] ?? light.at[1];
		return [{ id: l.id, x: l.box.x + dx, y: l.box.y + dy, radius: light.radius }];
	});
}

/** Box as percentages of the canvas, for absolute positioning. */
export function boxStyle(b: Box, pad = 0): string {
	const px = (n: number) => `${(n / CANVAS_W) * 100}%`;
	const py = (n: number) => `${(n / CANVAS_H) * 100}%`;
	return `left:${px(b.x - pad)};top:${py(b.y - pad)};width:${px(b.w + 2 * pad)};height:${py(b.h + 2 * pad)}`;
}

/**
 * The cabin is a stack of full-canvas transparent layers (CANVAS × CANVAS): the room base, every
 * owned item and the mascot. Each item's artwork sits at its own fixed spot; items may overlap
 * (a record player on a table) and are ordered by their `z` (higher = in front).
 * See static/cabin/README.md.
 */
export const CANVAS = 2000;

export type Box = { x: number; y: number; w: number; h: number };
/** One drawn item layer in the room. */
export type Layer = {
	id: string;
	url: string;
	name: string;
	z: number;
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
	{ id: string; kind: 'place' } | { id: string; kind: 'upgrade'; from: string; level: number };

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
/**
 * Platter of the record player art (centre and radii of its isometric ellipse, canvas px; the
 * same in every level). A vinyl on the player is drawn here. Update when the art moves.
 */
export const PLATTER = { cx: 910, cy: 787.6, rx: 34, ry: 20 };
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
 * lower on screen (closer to the viewer) in front. Keep in sync with scripts/measure-art.mjs.
 */
export function suggestedZ(kind: ItemKind, box: Box): number {
	return Z_BASE[kind] + Math.round(box.y + box.h);
}

export const ROOM_BASE_URL = '/cabin/room-base.svg';
export const MASCOT_URL = '/cabin/mascot.svg';
export const MASCOT_BOX: Box = { x: 920, y: 1047, w: 160, h: 193 };
export const MASCOT_Z = suggestedZ('floor', MASCOT_BOX);
/** Area of the canvas the room occupies (used for the default view). */
export const ROOM_BOX: Box = { x: 180, y: 300, w: 1640, h: 1400 };

/** Box as percentages of the canvas, for absolute positioning. */
export function boxStyle(b: Box, pad = 0): string {
	const p = (n: number) => `${(n / CANVAS) * 100}%`;
	return `left:${p(b.x - pad)};top:${p(b.y - pad)};width:${p(b.w + 2 * pad)};height:${p(b.h + 2 * pad)}`;
}

/** Background style that crops a full-canvas layer down to a box (square thumbnail). */
export function cropStyle(url: string, b: Box): string {
	const side = Math.min(CANVAS - 1, Math.max(b.w, b.h) * 1.15);
	const scale = CANVAS / side;
	const cx = b.x + b.w / 2;
	const cy = b.y + b.h / 2;
	const pos = (c: number) => Math.max(0, Math.min(1, (c - side / 2) / (CANVAS - side))) * 100;
	return `background-image:url("${url}");background-size:${scale * 100}%;background-position:${pos(cx)}% ${pos(cy)}%;background-repeat:no-repeat`;
}

export const itemBox = (i: { boxX: number; boxY: number; boxW: number; boxH: number }): Box => ({
	x: i.boxX,
	y: i.boxY,
	w: i.boxW,
	h: i.boxH
});

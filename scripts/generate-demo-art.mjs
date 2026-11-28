// Generates the demo PoC art (full-canvas 2000x2000 SVG layers) into static/cabin, plus
// static/cabin/manifest.json (kind, z overrides, parent items) used by scripts/measure-art.mjs.
// Usage: node scripts/generate-demo-art.mjs static/cabin
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
const K = 0.5774; // tan(30°)
const CANVAS = 2000;
const [OX, OY] = [1000, 735]; // back floor corner
const ROOM = 2; // floor side length in "units" (1 unit = 400px along the wall)
const WALL_H = 420;
const SIDE = ROOM * 400; // wall length in local px

// Offset applied while drawing one item, so each item can be designed around the origin and moved
// to its own spot. u/v in room units, wx/wh in wall-local px.
let OFF = { u: 0, v: 0, wx: 0, wh: 0 };

// ---------- helpers ----------
const P = (u, v, h = 0) => [
	OX + 400 * (u + OFF.u - (v + OFF.v)),
	OY + 231 * (u + OFF.u + v + OFF.v) - h
];
const pts = (arr) => arr.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
function shade(hex, f) {
	const n = parseInt(hex.slice(1), 16);
	const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) =>
		Math.max(0, Math.min(255, Math.round(f < 1 ? x * f : x + (255 - x) * (f - 1))))
	);
	return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
}
const poly = (p, fill, soft = 6) =>
	`<polygon points="${pts(p)}" fill="${fill}" stroke="${fill}" stroke-width="${soft}" stroke-linejoin="round"/>`;

/** Isometric box. u/v in 0..1 room units, h in px. */
function box(u0, u1, v0, v1, h0, h1, color, soft = 6) {
	return [
		poly([P(u0, v1, h0), P(u1, v1, h0), P(u1, v1, h1), P(u0, v1, h1)], shade(color, 0.9), soft),
		poly([P(u1, v0, h0), P(u1, v1, h0), P(u1, v1, h1), P(u1, v0, h1)], shade(color, 0.78), soft),
		poly([P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)], color, soft)
	].join('');
}
/** Isometric cylinder centered at (u,v), radius r (room units). */
function cyl(u, v, r, h0, h1, color) {
	const rx = 566 * r,
		ry = 327 * r;
	const [cx, cyb] = P(u, v, h0);
	const cyt = cyb - (h1 - h0);
	return (
		`<path d="M${cx - rx},${cyt} L${cx - rx},${cyb} A${rx},${ry} 0 0 0 ${cx + rx},${cyb} L${cx + rx},${cyt} Z" fill="${shade(color, 0.85)}"/>` +
		`<ellipse cx="${cx}" cy="${cyt}" rx="${rx}" ry="${ry}" fill="${color}"/>`
	);
}
const shadow = (u, v, r) => {
	const [cx, cy] = P(u, v, 0);
	return `<ellipse cx="${cx}" cy="${cy}" rx="${566 * r}" ry="${327 * r}" fill="#7A4A2A" opacity="0.18"/>`;
};
// local coordinate systems (local y = -height)
const shift = (inner) =>
	OFF.wx || OFF.wh ? `<g transform="translate(${OFF.wx} ${-OFF.wh})">${inner}</g>` : inner;
const rightWall = (inner) => `<g transform="matrix(1 ${K} 0 1 ${OX} ${OY})">${shift(inner)}</g>`; // x along u
const leftWall = (inner) => `<g transform="matrix(-1 ${K} 0 1 ${OX} ${OY})">${shift(inner)}</g>`; // x along v
const floor = (inner) =>
	`<g transform="matrix(1 ${K} -1 ${K} ${OX} ${OY})"><g transform="translate(${OFF.u * 400} ${OFF.v * 400})">${inner}</g></g>`; // x along u, y along v
const svg = (inner, defs = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS} ${CANVAS}" width="${CANVAS}" height="${CANVAS}">${defs ? `<defs>${defs}</defs>` : ''}${inner}</svg>\n`;

const C = {
	cocoa: '#4A2F22',
	terracotta: '#D96F4F',
	sage: '#6FA38A',
	mustard: '#F2B544',
	periwinkle: '#7C8FC9',
	walnut: '#8B5A36',
	cream: '#FFF7EC',
	white: '#FFFDF8',
	peach: '#FFE3D3',
	blush: '#F4A99B',
	caramel: '#C9A27C',
	sand: '#F5DFC2',
	sand2: '#F1D8B8',
	honey: '#C68C5C'
};

// ---------- base room ----------
function roomBase() {
	let stripes = '';
	for (let x = 0; x < SIDE; x += 36)
		stripes += `<rect x="${x}" y="-${WALL_H}" width="18" height="${WALL_H}" fill="${C.sand2}"/>`;
	const wallBody = `<rect x="0" y="-${WALL_H}" width="${SIDE}" height="${WALL_H}" fill="${C.sand}"/>${stripes}<rect x="0" y="-22" width="${SIDE}" height="22" fill="#E6C49B"/><rect x="0" y="-24" width="${SIDE}" height="4" fill="#D9B286"/>`;
	let planks = '';
	for (let y = 50; y < SIDE; y += 50)
		planks += `<rect x="0" y="${y - 1.5}" width="${SIDE}" height="3" fill="#B57B4D"/>`;
	for (let i = 0; i < SIDE / 50; i++) {
		for (const x0 of [50, 330, 610]) {
			const x = ((i * 137 + x0) % (SIDE - 100)) + 50;
			planks += `<rect x="${x}" y="${i * 50}" width="3" height="50" fill="#B57B4D"/>`;
		}
	}
	const windowAt = (x) => `
		<rect x="${x}" y="-360" width="150" height="170" rx="10" fill="${C.white}"/>
		<rect x="${x + 12}" y="-348" width="126" height="146" rx="4" fill="url(#sky)"/>
		<rect x="${x + 72}" y="-348" width="8" height="146" fill="${C.white}"/>
		<rect x="${x + 12}" y="-279" width="126" height="8" fill="${C.white}"/>
		<rect x="${x - 10}" y="-192" width="170" height="12" rx="6" fill="#E6C49B"/>`;
	const window_ = windowAt(140) + windowAt(430);
	const defs = `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9D8F0"/><stop offset="1" stop-color="#E4F3FA"/></linearGradient>`;
	return svg(
		[
			// floor slab thickness
			poly([P(0, ROOM, 0), P(ROOM, ROOM, 0), P(ROOM, ROOM, -26), P(0, ROOM, -26)], '#A8714A', 2),
			poly([P(ROOM, 0, 0), P(ROOM, ROOM, 0), P(ROOM, ROOM, -26), P(ROOM, 0, -26)], '#92603D', 2),
			floor(`<rect x="0" y="0" width="${SIDE}" height="${SIDE}" fill="${C.honey}"/>${planks}`),
			rightWall(wallBody),
			leftWall(wallBody + window_),
			// wall caps
			poly(
				[P(0, 0, WALL_H), P(ROOM, 0, WALL_H), P(ROOM, -0.02, WALL_H), P(0, -0.02, WALL_H)],
				'#EBCFA9',
				2
			),
			poly(
				[P(0, 0, WALL_H), P(0, ROOM, WALL_H), P(-0.02, ROOM, WALL_H), P(-0.02, 0, WALL_H)],
				'#EBCFA9',
				2
			),
			poly(
				[P(-0.02, ROOM, WALL_H), P(0, ROOM, WALL_H), P(0, ROOM, 0), P(-0.02, ROOM, 0)],
				'#E6C49B',
				2
			),
			poly(
				[P(ROOM, -0.02, WALL_H), P(ROOM, 0, WALL_H), P(ROOM, 0, 0), P(ROOM, -0.02, 0)],
				'#DDB88E',
				2
			)
		].join(''),
		defs
	);
}

function mascot() {
	const [cx, cy] = P(1, 1, 0);
	return svg(`
		${shadow(1, 1, 0.13)}
		<g class="mascot">
			<path d="M${cx - 78},${cy - 8} C${cx - 88},${cy - 110} ${cx - 40},${cy - 150} ${cx},${cy - 150} C${cx + 40},${cy - 150} ${cx + 88},${cy - 110} ${cx + 78},${cy - 8} C${cx + 60},${cy + 8} ${cx - 60},${cy + 8} ${cx - 78},${cy - 8} Z" fill="${C.peach}"/>
			<ellipse cx="${cx - 22}" cy="${cy - 140}" rx="26" ry="9" fill="#FFF1E8" opacity="0.8"/>
			<circle cx="${cx - 26}" cy="${cy - 78}" r="6" fill="${C.cocoa}"/>
			<circle cx="${cx + 26}" cy="${cy - 78}" r="6" fill="${C.cocoa}"/>
			<ellipse cx="${cx - 44}" cy="${cy - 58}" rx="12" ry="7" fill="${C.blush}" opacity="0.7"/>
			<ellipse cx="${cx + 44}" cy="${cy - 58}" rx="12" ry="7" fill="${C.blush}" opacity="0.7"/>
			<path d="M${cx - 8},${cy - 62} Q${cx},${cy - 55} ${cx + 8},${cy - 62}" stroke="${C.cocoa}" stroke-width="4" fill="none" stroke-linecap="round"/>
		</g>`);
}

// ---------- items ----------
const items = {};
/** id -> { kind: 'wall' | 'rug' | 'floor', z?: number, parent?: string } */
const meta = {};
/**
 * Registers an item drawn at the default spot of its original design, moved by `at`.
 * kind: 'wall' (hangs on a wall), 'rug' (flat on the floor) or 'floor' (stands on the floor).
 * parent: the item this one rests on; it gets parent's z + 1 and is only offered once the parent
 * is owned.
 */
function item(id, { kind, parent, at = {} }, draw) {
	OFF = { u: 0, v: 0, wx: 0, wh: 0, ...at };
	items[id] = svg(draw());
	meta[id] = { kind, ...(parent ? { parent } : {}) };
	OFF = { u: 0, v: 0, wx: 0, wh: 0 };
}

// ---- wall items ----
item('book-shelf', { kind: 'wall' }, () =>
	leftWall(`
	<rect x="110" y="-90" width="200" height="12" rx="4" fill="${C.walnut}"/>
	<rect x="122" y="-138" width="16" height="48" rx="3" fill="${C.terracotta}"/>
	<rect x="140" y="-130" width="14" height="40" rx="3" fill="${C.sage}"/>
	<rect x="156" y="-144" width="16" height="54" rx="3" fill="${C.mustard}"/>
	<rect x="174" y="-134" width="14" height="44" rx="3" fill="${C.periwinkle}"/>
	<rect x="240" y="-116" width="40" height="26" rx="8" fill="${C.terracotta}"/>
	<ellipse cx="260" cy="-122" rx="16" ry="12" fill="${C.sage}"/>`)
);
item('first-aid-cabinet', { kind: 'wall', at: { wx: 290, wh: 40 } }, () =>
	leftWall(`
	<rect x="140" y="-60" width="140" height="12" rx="4" fill="${C.walnut}"/>
	<rect x="160" y="-150" width="100" height="90" rx="12" fill="${C.white}" stroke="#E5D3C0" stroke-width="4"/>
	<rect x="200" y="-132" width="20" height="54" rx="4" fill="${C.terracotta}"/>
	<rect x="183" y="-115" width="54" height="20" rx="4" fill="${C.terracotta}"/>`)
);
item('family-photos', { kind: 'wall', at: { wx: 430 } }, () =>
	leftWall(`
	<rect x="190" y="-320" width="70" height="80" rx="6" fill="${C.white}"/><rect x="198" y="-312" width="54" height="64" fill="#F6D9B4"/>
	<circle cx="225" cy="-290" r="12" fill="${C.peach}"/><path d="M205,-248 Q225,-275 245,-248 Z" fill="${C.sage}"/>
	<rect x="270" y="-300" width="70" height="60" rx="6" fill="${C.white}"/><rect x="278" y="-292" width="54" height="44" fill="#DDE3F3"/>
	<circle cx="296" cy="-275" r="8" fill="${C.peach}"/><circle cx="315" cy="-272" r="10" fill="${C.peach}"/>
	<path d="M282,-248 Q305,-268 328,-248 Z" fill="${C.terracotta}"/>
	<rect x="230" y="-228" width="70" height="56" rx="6" fill="${C.white}"/><rect x="238" y="-220" width="54" height="40" fill="#FBE3C7"/>
	<path d="M265,-190 c-12,-8 -14,-20 -4,-22 c4,0 4,4 4,4 c0,0 0,-4 4,-4 c10,2 8,14 -4,22z" fill="${C.terracotta}"/>`)
);
item('wall-clock', { kind: 'wall' }, () =>
	rightWall(`
	<circle cx="90" cy="-300" r="34" fill="${C.walnut}"/><circle cx="90" cy="-300" r="27" fill="${C.white}"/>
	<path d="M90,-300 L90,-318 M90,-300 L103,-292" stroke="${C.cocoa}" stroke-width="5" stroke-linecap="round"/>`)
);
item('ocean-poster', { kind: 'wall', at: { wx: -60 } }, () =>
	rightWall(`
	<rect x="200" y="-330" width="120" height="150" rx="6" fill="${C.white}"/>
	<rect x="212" y="-318" width="96" height="126" fill="#CDE8F2"/>
	<path d="M212,-240 Q236,-252 260,-240 T308,-240 L308,-192 L212,-192 Z" fill="#4C8DB5"/>
	<path d="M236,-275 Q262,-300 290,-276 Q262,-262 236,-275 Z" fill="${C.periwinkle}"/>
	<path d="M290,-276 l12,-10 l-2,14 z" fill="${C.periwinkle}"/>`)
);
item('sunset-print', { kind: 'wall', at: { wx: 90 } }, () =>
	rightWall(`
	<rect x="200" y="-330" width="120" height="150" rx="6" fill="${C.white}"/>
	<rect x="212" y="-318" width="96" height="126" fill="#F6D9B4"/>
	<circle cx="260" cy="-270" r="22" fill="${C.mustard}"/>
	<path d="M212,-235 L308,-245 L308,-192 L212,-192 Z" fill="${C.terracotta}"/>`)
);
item('moon-poster', { kind: 'wall', at: { wx: 290 } }, () =>
	rightWall(`
	<rect x="200" y="-330" width="110" height="150" rx="6" fill="${C.white}"/>
	<rect x="210" y="-320" width="90" height="130" fill="#2F3A6B"/>
	<circle cx="270" cy="-290" r="14" fill="#F7E7A6"/>
	<circle cx="228" cy="-250" r="2.5" fill="#F7E7A6"/><circle cx="280" cy="-230" r="2" fill="#F7E7A6"/><circle cx="240" cy="-210" r="2.5" fill="#F7E7A6"/>`)
);
item('bird-house', { kind: 'wall', at: { wx: 640 } }, () =>
	rightWall(`
	<rect x="62" y="-290" width="56" height="60" rx="6" fill="${C.sage}"/>
	<path d="M52,-288 L90,-322 L128,-288 Z" fill="${C.terracotta}" stroke="${C.terracotta}" stroke-width="6" stroke-linejoin="round"/>
	<circle cx="90" cy="-262" r="11" fill="${C.cocoa}"/>
	<rect x="86" y="-244" width="8" height="18" rx="3" fill="${C.walnut}"/>`)
);

// ---- rugs (flat on the floor; designed around floor-local (220, 220) = (0.55, 0.55)) ----
item('terracotta-rug', { kind: 'rug', at: { u: 0.45, v: 0.45 } }, () =>
	floor(`<rect x="150" y="150" width="140" height="140" rx="22" fill="${C.terracotta}" opacity="0.92"/>
	<rect x="164" y="164" width="112" height="112" rx="14" fill="none" stroke="#F4B49C" stroke-width="5"/>`)
);
item('round-rug', { kind: 'rug', at: { u: 1.0, v: 0.2 } }, () =>
	floor(
		`<circle cx="220" cy="220" r="82" fill="${C.periwinkle}"/><circle cx="220" cy="220" r="62" fill="none" stroke="#B5C1E6" stroke-width="6"/><circle cx="220" cy="220" r="34" fill="none" stroke="#B5C1E6" stroke-width="6"/>`
	)
);
item('alphabet-rug', { kind: 'rug', at: { u: 0.2, v: 1.0 } }, () =>
	floor(`<rect x="150" y="150" width="140" height="140" rx="22" fill="${C.white}"/>
	${[0, 1, 2, 3]
		.map((i) =>
			[0, 1, 2, 3]
				.map(
					(j) =>
						`<rect x="${158 + i * 32}" y="${158 + j * 32}" width="28" height="28" rx="6" fill="${[C.terracotta, C.sage, C.mustard, C.periwinkle][(i + j) % 4]}" opacity="0.9"/>`
				)
				.join('')
		)
		.join('')}`)
);

// ---- floor items ----
function lampAt(u, v, shadeColor) {
	return (
		shadow(u, v, 0.05) +
		cyl(u, v, 0.045, 0, 8, C.walnut) +
		cyl(u, v, 0.008, 8, 200, C.walnut) +
		cyl(u, v, 0.06, 180, 250, shadeColor)
	);
}
item('floor-lamp', { kind: 'floor' }, () => lampAt(0.1, 0.1, C.mustard));
item('warm-lantern', { kind: 'floor', at: { u: 1.78, v: 0.04 } }, () => {
	const [lx, ly] = P(0.1, 0.1, 55);
	return (
		shadow(0.1, 0.1, 0.06) +
		box(0.06, 0.14, 0.06, 0.14, 0, 90, C.walnut) +
		box(0.07, 0.13, 0.07, 0.13, 90, 100, C.walnut) +
		`<ellipse cx="${lx}" cy="${ly + 20}" rx="16" ry="24" fill="${C.mustard}"/>` +
		`<ellipse cx="${lx}" cy="${ly + 26}" rx="8" ry="12" fill="#FFF3C4"/>`
	);
});

// table along the left wall (designed at u .1-.3, v .31-.53)
function table(top, legs) {
	return (
		shadow(0.2, 0.42, 0.09) +
		box(0.12, 0.14, 0.33, 0.35, 0, 70, legs, 3) +
		box(0.26, 0.28, 0.33, 0.35, 0, 70, legs, 3) +
		box(0.12, 0.14, 0.49, 0.51, 0, 70, legs, 3) +
		box(0.26, 0.28, 0.49, 0.51, 0, 70, legs, 3) +
		box(0.1, 0.3, 0.31, 0.53, 70, 82, top)
	);
}
item('side-table', { kind: 'floor' }, () => {
	const [px, py] = P(0.13, 0.35, 120);
	return (
		table(C.walnut, shade(C.walnut, 0.85)) +
		cyl(0.13, 0.35, 0.022, 82, 106, C.sage) +
		`<ellipse cx="${px}" cy="${py}" rx="16" ry="14" fill="${C.sage}"/>`
	);
});
// rests on the side table
item('record-player', { kind: 'floor', parent: 'side-table' }, () => {
	const [dx, dy] = P(0.22, 0.445, 101);
	return (
		box(0.16, 0.28, 0.38, 0.51, 82, 100, C.terracotta) +
		`<ellipse cx="${dx}" cy="${dy}" rx="34" ry="20" fill="${C.cocoa}"/><ellipse cx="${dx}" cy="${dy}" rx="9" ry="5" fill="${C.mustard}"/>`
	);
});
item(
	'kids-desk',
	{ kind: 'floor', at: { v: 0.4 } },
	() =>
		table(C.mustard, C.periwinkle) +
		box(0.15, 0.25, 0.36, 0.46, 82, 90, C.white, 3) +
		box(0.2, 0.22, 0.44, 0.5, 82, 86, C.terracotta, 2) +
		cyl(0.25, 0.36, 0.02, 82, 105, C.sage)
);
function basket(color, fill) {
	return shadow(0.2, 0.42, 0.07) + cyl(0.2, 0.42, 0.06, 0, 40, color) + fill(P(0.2, 0.42, 44));
}
item('harvest-basket', { kind: 'floor', at: { u: 0.35, v: 0.2 } }, () =>
	basket(
		C.mustard,
		([x, y]) =>
			`<ellipse cx="${x - 14}" cy="${y}" rx="14" ry="12" fill="${C.terracotta}"/><ellipse cx="${x + 12}" cy="${y + 2}" rx="13" ry="11" fill="${C.sage}"/><ellipse cx="${x}" cy="${y - 8}" rx="12" ry="10" fill="#E9C46A"/>`
	)
);
item('bread-basket', { kind: 'floor', at: { u: 1.4, v: 1.38 } }, () =>
	basket(
		C.walnut,
		([x, y]) =>
			`<ellipse cx="${x - 10}" cy="${y - 4}" rx="30" ry="14" fill="#E0A458"/><ellipse cx="${x + 14}" cy="${y + 2}" rx="22" ry="12" fill="#C98A3E"/>`
	)
);

// beds along the right wall
function bed(blanket) {
	return (
		shadow(0.62, 0.17, 0.2) +
		box(0.38, 0.86, 0.03, 0.34, 0, 40, C.walnut) +
		box(0.4, 0.84, 0.05, 0.32, 40, 66, C.white) +
		box(0.38, 0.41, 0.03, 0.34, 40, 130, C.walnut) +
		box(0.43, 0.53, 0.08, 0.29, 66, 80, '#FBF1E4') +
		box(0.56, 0.85, 0.04, 0.33, 60, 72, blanket)
	);
}
item('cozy-bed', { kind: 'floor', at: { u: 0.2 } }, () => bed(C.sage));
item(
	'rescue-blanket-bed',
	{ kind: 'floor', at: { u: 0.75 } },
	() => bed(C.terracotta) + box(0.6, 0.85, 0.15, 0.22, 72, 74, C.white, 2)
);

// seats (designed around (0.25, 0.75))
function armchair(color) {
	return (
		shadow(0.25, 0.75, 0.12) +
		box(0.12, 0.38, 0.62, 0.88, 0, 50, color) +
		box(0.12, 0.17, 0.62, 0.88, 50, 120, color) +
		box(0.12, 0.38, 0.62, 0.67, 50, 85, shade(color, 0.95)) +
		box(0.12, 0.38, 0.83, 0.88, 50, 85, shade(color, 0.95))
	);
}
item('armchair', { kind: 'floor', at: { v: 0.45 } }, () => armchair(C.sage));
item('sleeping-cat', { kind: 'floor', at: { v: 1.0 } }, () => {
	const [cx, cy] = P(0.27, 0.75, 50);
	return (
		armchair(C.mustard) +
		`<ellipse cx="${cx}" cy="${cy - 18}" rx="44" ry="24" fill="${C.walnut}"/><circle cx="${cx - 34}" cy="${cy - 32}" r="18" fill="${C.walnut}"/><path d="M${cx - 48},${cy - 44} l4,-16 l10,10 z M${cx - 30},${cy - 48} l8,-14 l6,14 z" fill="${C.walnut}"/><path d="M${cx - 42},${cy - 32} q4,3 8,0 M${cx - 30},${cy - 32} q4,3 8,0" stroke="${C.cocoa}" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M${cx + 40},${cy - 14} q24,-4 18,-26" stroke="${C.walnut}" stroke-width="9" fill="none" stroke-linecap="round"/>`
	);
});
item('bean-bag', { kind: 'floor', at: { u: 0.5, v: 0.95 } }, () => {
	const [x, y] = P(0.25, 0.75);
	return (
		shadow(0.25, 0.75, 0.12) +
		`<path d="M${x - 95},${y} C${x - 100},${y - 90} ${x + 100},${y - 90} ${x + 95},${y} Q${x},${y + 30} ${x - 95},${y} Z" fill="${C.periwinkle}"/>` +
		`<path d="M${x - 60},${y - 40} Q${x},${y - 20} ${x + 60},${y - 40}" stroke="#93A3D6" stroke-width="6" fill="none" stroke-linecap="round"/>`
	);
});
function plushAt(u, v, body, ears, extra = '') {
	const [cx, cy] = P(u, v);
	return (
		shadow(u, v, 0.1) +
		`<ellipse cx="${cx}" cy="${cy - 45}" rx="62" ry="50" fill="${body}"/>` +
		`<circle cx="${cx - 44}" cy="${cy - 120}" r="18" fill="${ears}"/><circle cx="${cx + 44}" cy="${cy - 120}" r="18" fill="${ears}"/>` +
		`<circle cx="${cx}" cy="${cy - 100}" r="46" fill="${body}"/>` +
		extra
	);
}
item('panda-beanbag', { kind: 'floor', at: { u: 0.95, v: 1.0 } }, () => {
	const [cx, cy] = P(0.25, 0.75);
	return plushAt(
		0.25,
		0.75,
		C.white,
		C.cocoa,
		`<ellipse cx="${cx - 18}" cy="${cy - 104}" rx="12" ry="15" fill="${C.cocoa}"/><ellipse cx="${cx + 18}" cy="${cy - 104}" rx="12" ry="15" fill="${C.cocoa}"/><circle cx="${cx - 17}" cy="${cy - 106}" r="4" fill="${C.white}"/><circle cx="${cx + 17}" cy="${cy - 106}" r="4" fill="${C.white}"/><ellipse cx="${cx}" cy="${cy - 84}" rx="7" ry="5" fill="${C.cocoa}"/><ellipse cx="${cx - 48}" cy="${cy - 30}" rx="18" ry="24" fill="${C.cocoa}"/><ellipse cx="${cx + 48}" cy="${cy - 30}" rx="18" ry="24" fill="${C.cocoa}"/>`
	);
});
item('bear-plush', { kind: 'floor', at: { u: 1.3, v: 0.0 } }, () => {
	const [cx, cy] = P(0.25, 0.75);
	return plushAt(
		0.25,
		0.75,
		'#A86F45',
		'#A86F45',
		`<circle cx="${cx - 44}" cy="${cy - 120}" r="9" fill="#E8B48A"/><circle cx="${cx + 44}" cy="${cy - 120}" r="9" fill="#E8B48A"/><ellipse cx="${cx}" cy="${cy - 86}" rx="20" ry="15" fill="#E8B48A"/><ellipse cx="${cx}" cy="${cy - 92}" rx="7" ry="5" fill="${C.cocoa}"/><circle cx="${cx - 17}" cy="${cy - 110}" r="5" fill="${C.cocoa}"/><circle cx="${cx + 17}" cy="${cy - 110}" r="5" fill="${C.cocoa}"/><ellipse cx="${cx}" cy="${cy - 38}" rx="34" ry="28" fill="#E8B48A"/><path d="M${cx - 30},${cy - 64} l30,10 l30,-10 l-6,14 l-24,-4 l-24,4 z" fill="${C.terracotta}"/>`
	);
});

// plants (designed around (0.9, 0.42))
item('potted-monstera', { kind: 'floor', at: { u: 0.95, v: 0.23 } }, () => {
	const [cx, cy] = P(0.9, 0.42, 70);
	const leaf = (dx, dy, rot, s = 1) =>
		`<ellipse cx="${cx + dx}" cy="${cy + dy}" rx="${22 * s}" ry="${40 * s}" transform="rotate(${rot} ${cx + dx} ${cy + dy})" fill="#4E8A6D" stroke="#3F7359" stroke-width="3"/>`;
	return (
		shadow(0.9, 0.42, 0.07) +
		cyl(0.9, 0.42, 0.055, 0, 70, C.terracotta) +
		`<path d="M${cx},${cy} L${cx - 20},${cy - 60} M${cx},${cy} L${cx + 22},${cy - 70} M${cx},${cy} L${cx},${cy - 90}" stroke="#4F7F69" stroke-width="5" stroke-linecap="round"/>` +
		leaf(-30, -70, -35) +
		leaf(30, -80, 35) +
		leaf(0, -105, 0, 1.1) +
		leaf(-12, -40, -60, 0.8) +
		leaf(14, -44, 60, 0.8)
	);
});
item('cactus-trio', { kind: 'floor', at: { u: 0.95, v: 0.85 } }, () => {
	const one = (u, v, color, h) =>
		shadow(u, v, 0.04) +
		cyl(u, v, 0.035, 0, 30, color) +
		`<rect x="${P(u, v, 30)[0] - 11}" y="${P(u, v, 30)[1] - h}" width="22" height="${h}" rx="11" fill="${C.sage}"/>`;
	return (
		one(0.86, 0.36, C.terracotta, 50) +
		one(0.94, 0.4, C.mustard, 80) +
		one(0.9, 0.48, C.periwinkle, 40)
	);
});

mkdirSync(join(out, 'items'), { recursive: true });
writeFileSync(join(out, 'room-base.svg'), roomBase());
writeFileSync(join(out, 'mascot.svg'), mascot());
for (const [slug, s] of Object.entries(items)) writeFileSync(join(out, 'items', `${slug}.svg`), s);
writeFileSync(
	join(out, 'manifest.json'),
	JSON.stringify({ canvas: CANVAS, items: meta }, null, '\t') + '\n'
);
console.log('wrote', Object.keys(items).length, 'items');

// ---------- composed hero + logo ----------
const inner = (s) => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const heroParts = [
	roomBase(),
	items['wall-clock'],
	items['sunset-print'],
	items['moon-poster'],
	items['book-shelf'],
	items['terracotta-rug'],
	items['round-rug'],
	items['floor-lamp'],
	items['side-table'],
	items['record-player'],
	items['cozy-bed'],
	items['armchair'],
	items['bean-bag'],
	mascot(),
	items['potted-monstera'],
	items['cactus-trio']
];
writeFileSync(
	join(out, 'hero.svg'),
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="170 290 1660 1420">${heroParts.map(inner).join('')}</svg>\n`
);
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M8 22 24 8l16 14v18a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V22Z" fill="${C.terracotta}" stroke="${C.terracotta}" stroke-width="4" stroke-linejoin="round"/><path d="M24 35s-7-4.3-7-9a3.6 3.6 0 0 1 7-1.6A3.6 3.6 0 0 1 31 26c0 4.7-7 9-7 9Z" fill="${C.white}"/></svg>\n`;
writeFileSync(join(out, 'logo.svg'), logo);

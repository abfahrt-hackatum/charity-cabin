/**
 * Renders the "share your cabin" card: a 9:16 story image (1080 × 1920) with a snapshot of the
 * room on top and the donor's giving stats below, Spotify-Wrapped style. Browser only (canvas).
 */
import {
	CANVAS_H,
	CANVAS_W,
	PLATTER,
	ROOM_BASE_URL,
	ROOM_BOX,
	mochiLayer,
	type Layer,
	type VinylArt
} from './canvas';

export const CARD_W = 1080;
export const CARD_H = 1920;
const FOOTER = 'Give monthly, build your own cozy cabin';

export type ShareStats = {
	name: string;
	totalCents: number;
	/** Start of the recurring gift (ms). */
	since: number | null;
	ngos: { name: string; color: string }[];
};

const C = {
	cream: '#FFF7EC',
	card: '#FFFDF8',
	cocoa: '#4A2F22',
	mocha: '#8A6550',
	sand: '#F5DFC2',
	line: '#F0DCC4',
	clay: '#C7603F',
	clayDark: '#9A4A2E',
	mustard: '#F2B544',
	edge: '#D48A1C',
	core: '#FCD987',
	sage: '#6FA38A',
	peri: '#7C8FC9',
	terracotta: '#D96F4F'
};
const HEAD = (px: number) => `600 ${px}px Fredoka, ui-rounded, system-ui, sans-serif`;
const BODY = (px: number, w = 700) => `${w} ${px}px Nunito, ui-rounded, system-ui, sans-serif`;

function loadImage(url: string): Promise<HTMLImageElement | null> {
	return new Promise((res) => {
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => res(img);
		img.onerror = () => res(null); // a missing layer must not break the card
		img.src = url;
	});
}

function roundRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number
) {
	ctx.beginPath();
	ctx.roundRect(x, y, w, h, r);
}

/** The Glimmer sparkle (same paths as Glimmer.svelte), drawn centred at x,y with the given size. */
function glimmer(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot = 0) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(rot);
	ctx.scale(size / 24, size / 24);
	ctx.translate(-12, -12);
	ctx.lineJoin = 'round';
	const mini = new Path2D(
		'M19.5 1 Q20.2 3.8 23 4.5 Q20.2 5.2 19.5 8 Q18.8 5.2 16 4.5 Q18.8 3.8 19.5 1Z'
	);
	const body = new Path2D(
		'M11 2.75 Q13.9 10.1 20.2 13 Q13.9 15.9 11 23.25 Q8.1 15.9 1.8 13 Q8.1 10.1 11 2.75Z'
	);
	const core = new Path2D(
		'M11 7.5 Q12.35 11.6 15.8 13 Q12.35 14.4 11 18.5 Q9.65 14.4 6.2 13 Q9.65 11.6 11 7.5Z'
	);
	ctx.fillStyle = C.mustard;
	ctx.strokeStyle = C.edge;
	ctx.lineWidth = 1;
	ctx.fill(mini);
	ctx.stroke(mini);
	ctx.lineWidth = 1.6;
	ctx.fill(body);
	ctx.stroke(body);
	ctx.fillStyle = C.core;
	ctx.fill(core);
	ctx.restore();
}

const euro = (cents: number) =>
	new Intl.NumberFormat('en-IE', {
		style: 'currency',
		currency: 'EUR',
		maximumFractionDigits: cents % 100 ? 2 : 0
	}).format(cents / 100);

/** A branded vinyl (as in Vinyl.svelte), squashed into the record player's platter ellipse. */
function drawVinyl(
	ctx: CanvasRenderingContext2D,
	vinyl: VinylArt,
	logo: HTMLImageElement | null,
	cx: number,
	cy: number,
	r: number
) {
	const u = r / 50; // Vinyl.svelte draws on a 100-unit square
	const circle = (radius: number) => {
		ctx.beginPath();
		ctx.arc(0, 0, radius * u, 0, Math.PI * 2);
	};
	ctx.save();
	ctx.translate(cx, cy);
	ctx.scale(1, PLATTER.ry / PLATTER.rx);
	circle(48);
	ctx.fillStyle = C.cocoa;
	ctx.fill();
	circle(20);
	ctx.fillStyle = vinyl.color;
	ctx.fill();
	circle(14.5);
	ctx.fillStyle = C.card;
	ctx.fill();
	if (logo) {
		ctx.save();
		circle(13);
		ctx.clip();
		ctx.drawImage(logo, -10.5 * u, -10.5 * u, 21 * u, 21 * u);
		ctx.restore();
	}
	ctx.restore();
}

/** Shrinks the font until the text fits maxWidth. */
function fitFont(
	ctx: CanvasRenderingContext2D,
	text: string,
	font: (px: number) => string,
	px: number,
	maxWidth: number
) {
	ctx.font = font(px);
	while (px > 20 && ctx.measureText(text).width > maxWidth) ctx.font = font((px -= 4));
	return px;
}

export async function renderShareCard(
	layers: Layer[],
	stats: ShareStats
): Promise<HTMLCanvasElement> {
	const stack = [...layers, mochiLayer(layers)].sort((a, b) => a.z - b.z);
	const vinyl = layers.find((l) => l.vinyl)?.vinyl ?? null;
	const vinylLogo = vinyl?.logoUrl ? await loadImage(vinyl.logoUrl) : null;
	const [base, ...imgs] = await Promise.all([
		loadImage(ROOM_BASE_URL),
		...stack.map((l) => loadImage(l.url)),
		document.fonts.load(HEAD(150)),
		document.fonts.load(BODY(40)),
		document.fonts.load(BODY(40, 800))
	]).then((r) => r.slice(0, stack.length + 1) as (HTMLImageElement | null)[]);

	const cv = document.createElement('canvas');
	cv.width = CARD_W;
	cv.height = CARD_H;
	const ctx = cv.getContext('2d')!;

	// background with soft, flat colour blobs
	ctx.fillStyle = C.cream;
	ctx.fillRect(0, 0, CARD_W, CARD_H);
	const blob = (x: number, y: number, r: number, color: string, a: number) => {
		ctx.globalAlpha = a;
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.globalAlpha = 1;
	};
	blob(80, 120, 300, C.mustard, 0.22);
	blob(1060, 640, 260, C.sage, 0.18);
	blob(-40, 1380, 280, C.peri, 0.16);
	blob(1000, 1860, 320, C.terracotta, 0.16);

	// header
	const logo = await loadImage('/cabin/logo.svg');
	if (logo) ctx.drawImage(logo, 80, 86, 64, 64);
	ctx.fillStyle = C.cocoa;
	ctx.textBaseline = 'middle';
	ctx.textAlign = 'left';
	ctx.font = HEAD(44);
	ctx.fillText('Charity Cabin', 160, 120);
	ctx.textAlign = 'right';
	ctx.font = BODY(30, 800);
	ctx.fillStyle = C.mocha;
	ctx.fillText(`${stats.name}'s cabin`.toUpperCase(), CARD_W - 80, 120);

	// room snapshot in a rounded frame
	const fw = CARD_W - 120;
	const fh = 820;
	const fx = 60;
	const fy = 200;
	ctx.save();
	ctx.shadowColor = 'rgba(154, 74, 46, 0.28)';
	ctx.shadowBlur = 50;
	ctx.shadowOffsetY = 18;
	roundRect(ctx, fx, fy, fw, fh, 56);
	ctx.fillStyle = C.sand;
	ctx.fill();
	ctx.restore();
	ctx.save();
	roundRect(ctx, fx, fy, fw, fh, 56);
	ctx.clip();
	ctx.fillStyle = C.card;
	ctx.fillRect(fx, fy, fw, fh);
	// canvas px → card px: the whole room, centred in the frame
	const k = Math.min(fw / ROOM_BOX.w, fh / ROOM_BOX.h);
	const ox = fx + (fw - ROOM_BOX.w * k) / 2;
	const oy = fy + (fh - ROOM_BOX.h * k) / 2;
	const at = (x: number, y: number): [number, number] => [
		ox + (x - ROOM_BOX.x) * k,
		oy + (y - ROOM_BOX.y) * k
	];
	[base, ...imgs].forEach((img, i) => {
		const layer = i > 0 ? stack[i - 1] : undefined;
		// the room base fills the canvas; every item sprite is drawn at its box
		const b = layer?.box ?? { x: 0, y: 0, w: CANVAS_W, h: CANVAS_H };
		if (img) {
			const [x, y] = at(b.x, b.y);
			ctx.drawImage(img, x, y, b.w * k, b.h * k);
		}
		// the vinyl lies on the record player, right above it
		if (layer?.vinyl && vinyl) {
			drawVinyl(ctx, vinyl, vinylLogo, ...at(PLATTER.cx, PLATTER.cy), PLATTER.rx * k);
		}
	});
	ctx.restore();
	roundRect(ctx, fx, fy, fw, fh, 56);
	ctx.lineWidth = 6;
	ctx.strokeStyle = C.card;
	ctx.stroke();

	// sparkles around the frame
	glimmer(ctx, fx + fw - 30, fy + 10, 96, 0.15);
	glimmer(ctx, fx + 20, fy + fh - 10, 64, -0.2);

	// stats
	let y = fy + fh + 130;
	ctx.textAlign = 'center';
	ctx.fillStyle = C.mocha;
	ctx.font = BODY(38, 800);
	ctx.fillText('I have donated', CARD_W / 2, y);
	y += 155;
	const total = euro(stats.totalCents);
	fitFont(ctx, total, HEAD, 230, CARD_W - 160);
	ctx.fillStyle = C.clay;
	ctx.fillText(total, CARD_W / 2, y);

	// "regular since" pill
	y += 175;
	const sinceText = stats.since
		? `Regular giver since ${new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(stats.since)}`
		: 'Just getting started';
	ctx.font = HEAD(46);
	const pw = ctx.measureText(sinceText).width + 120;
	ctx.fillStyle = C.clayDark;
	roundRect(ctx, (CARD_W - pw) / 2, y - 50 + 8, pw, 100, 50);
	ctx.fill();
	ctx.fillStyle = C.clay;
	roundRect(ctx, (CARD_W - pw) / 2, y - 50, pw, 100, 50);
	ctx.fill();
	ctx.fillStyle = '#FFFFFF';
	ctx.fillText(sinceText, CARD_W / 2, y + 2);

	// NGO chips: wrap onto up to two centred rows; what doesn't fit becomes a "+N more" chip
	if (stats.ngos.length) {
		y += 140;
		ctx.font = BODY(32, 800);
		const gap = 20;
		const maxW = CARD_W - 120;
		type Chip = { name: string; color: string | null; w: number };
		const chipOf = (name: string, color: string | null): Chip => ({
			name,
			color,
			w: ctx.measureText(name).width + (color ? 90 : 60)
		});
		const rows: Chip[][] = [[]];
		const rowW = (r: Chip[]) => r.reduce((a, c) => a + c.w, 0) + gap * Math.max(0, r.length - 1);
		let shown = 0;
		for (const n of stats.ngos) {
			const chip = chipOf(n.name, n.color);
			const row = rows[rows.length - 1];
			if (row.length && rowW(row) + gap + chip.w > maxW) {
				if (rows.length === 2) break;
				rows.push([]);
			}
			rows[rows.length - 1].push(chip);
			shown++;
		}
		const rest = stats.ngos.length - shown;
		if (rest > 0) {
			const last = rows[rows.length - 1];
			const more = (k: number) => chipOf(`+${k} more`, null);
			let k = rest;
			while (last.length > 1 && rowW(last) + gap + more(k).w > maxW) {
				last.pop();
				k++;
			}
			last.push(more(k));
		}
		ctx.textAlign = 'left';
		rows.forEach((row, r) => {
			let x = (CARD_W - rowW(row)) / 2;
			const cy = y + r * 92;
			for (const c of row) {
				ctx.fillStyle = C.card;
				roundRect(ctx, x, cy - 36, c.w, 72, 36);
				ctx.fill();
				ctx.lineWidth = 3;
				ctx.strokeStyle = C.line;
				ctx.stroke();
				if (c.color) {
					ctx.fillStyle = c.color;
					ctx.beginPath();
					ctx.arc(x + 38, cy, 12, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.fillStyle = c.color ? C.cocoa : C.mocha;
				ctx.fillText(c.name, x + (c.color ? 62 : 30), cy + 1);
				x += c.w + gap;
			}
		});
	}

	// footer
	ctx.textAlign = 'center';
	ctx.fillStyle = C.cocoa;
	fitFont(ctx, FOOTER, HEAD, 40, CARD_W - 340);
	ctx.fillText(FOOTER, CARD_W / 2, CARD_H - 90);
	glimmer(ctx, 120, CARD_H - 92, 44, -0.2);
	glimmer(ctx, CARD_W - 120, CARD_H - 92, 44, 0.2);

	return cv;
}

export const canvasToBlob = (cv: HTMLCanvasElement) =>
	new Promise<Blob>((res, rej) =>
		cv.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png')
	);

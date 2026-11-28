// Generates demo upgrade art: items/<id>@2.svg and items/<id>@3.svg from items/<id>.svg by adding
// a warm glow and sparkles around the item (placeholder until real level art exists).
// Needs `rsvg-convert` and ImageMagick (`magick`). Usage: node scripts/generate-level-art.mjs static/cabin
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'static/cabin';
const { canvas } = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));

function bbox(file) {
	const png = execFileSync('rsvg-convert', ['-w', String(canvas), '-h', String(canvas), file]);
	const out = execFileSync('magick', ['-', '-format', '%@', 'info:'], { input: png }).toString();
	const m = out.match(/(\d+)x(\d+)\+(\d+)\+(\d+)/);
	return { x: +m[3], y: +m[4], w: +m[1], h: +m[2] };
}

const sparkle = (cx, cy, r, color = '#F2B544') =>
	`<path d="M${cx},${cy - r} Q${cx + r * 0.18},${cy - r * 0.18} ${cx + r},${cy} Q${cx + r * 0.18},${cy + r * 0.18} ${cx},${cy + r} Q${cx - r * 0.18},${cy + r * 0.18} ${cx - r},${cy} Q${cx - r * 0.18},${cy - r * 0.18} ${cx},${cy - r} Z" fill="${color}" stroke="#D48A1C" stroke-width="${Math.max(1.5, r * 0.12)}" stroke-linejoin="round"/>`;

function variant(svg, box, level) {
	const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
	const head = svg.match(/^<svg[^>]*>/)[0];
	const { x, y, w, h } = box;
	const cx = x + w / 2;
	const cy = y + h / 2;
	const r = Math.max(12, Math.min(34, Math.min(w, h) * 0.14));
	const id = `glow${level}`;
	const glow = `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#F2B544" stop-opacity="${level === 2 ? 0.28 : 0.45}"/><stop offset="1" stop-color="#F2B544" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy}" rx="${w * 0.75}" ry="${h * 0.75}" fill="url(#${id})"/>`;
	const sparkles =
		level === 2
			? [sparkle(x + w + r * 0.2, y + r * 0.6, r), sparkle(x - r * 0.3, y + h * 0.35, r * 0.7)]
			: [
					sparkle(x + w + r * 0.2, y + r * 0.4, r * 1.1),
					sparkle(x - r * 0.4, y + h * 0.3, r * 0.8),
					sparkle(x + w * 0.85, y + h + r * 0.1, r * 0.65),
					sparkle(cx, y - r * 1.1, r * 0.9, '#FFE08A')
				];
	return `${head}${glow}${inner}${sparkles.join('')}</svg>\n`;
}

const itemsDir = join(dir, 'items');
for (const file of readdirSync(itemsDir).filter((f) => f.endsWith('.svg') && !f.includes('@'))) {
	const path = join(itemsDir, file);
	const svg = readFileSync(path, 'utf8');
	const box = bbox(path);
	for (const level of [2, 3])
		writeFileSync(join(itemsDir, file.replace('.svg', `@${level}.svg`)), variant(svg, box, level));
}
console.error('wrote level 2 and 3 variants');

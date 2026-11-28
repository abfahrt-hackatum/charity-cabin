// Measures the bounding box of every demo item layer and derives its z (layer order).
// Needs `rsvg-convert` and ImageMagick (`magick`). Prints SQL UPDATE statements for a migration.
// Usage: node scripts/measure-art.mjs static/cabin > drizzle/000X_update_spots.sql
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'static/cabin';
const { canvas, items } = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));

// Keep in sync with suggestedZ() in src/lib/cabin/canvas.ts
const BASE = { wall: 0, rug: 5000, floor: 10000 };
const suggestedZ = (kind, box) => BASE[kind] + box.y + box.h;

function bbox(file) {
	const png = execFileSync('rsvg-convert', ['-w', String(canvas), '-h', String(canvas), file]);
	const out = execFileSync('magick', ['-', '-format', '%@', 'info:'], { input: png }).toString();
	const m = out.match(/(\d+)x(\d+)\+(\d+)\+(\d+)/);
	if (!m) throw new Error(`no bbox for ${file}: ${out}`);
	return { x: +m[3], y: +m[4], w: +m[1], h: +m[2] };
}

const union = (a, b) => {
	const x = Math.min(a.x, b.x);
	const y = Math.min(a.y, b.y);
	return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
const exists = (f) => {
	try {
		readFileSync(f);
		return true;
	} catch {
		return false;
	}
};

const result = {};
for (const [id, meta] of Object.entries(items)) {
	// z comes from the level-1 art; the box covers every level (highlight, thumbnail)
	const base = bbox(join(dir, 'items', `${id}.svg`));
	let box = base;
	const levels = [2, 3].filter((l) => exists(join(dir, 'items', `${id}@${l}.svg`)));
	for (const l of levels) box = union(box, bbox(join(dir, 'items', `${id}@${l}.svg`)));
	result[id] = { ...meta, box, levels, z: suggestedZ(meta.kind, base) };
}
for (const r of Object.values(result)) if (r.parent) r.z = result[r.parent].z + 1;

const q = (s) => `'${s.replaceAll("'", "''")}'`;
for (const [id, r] of Object.entries(result)) {
	console.log(
		`UPDATE item SET kind = ${q(r.kind)}, z = ${r.z}, box_x = ${r.box.x}, box_y = ${r.box.y}, box_w = ${r.box.w}, box_h = ${r.box.h}, parent_id = ${r.parent ? q(r.parent) : 'NULL'}, layer_url = ${q(`/cabin/items/${id}.svg`)}, layer_url_2 = ${r.levels.includes(2) ? q(`/cabin/items/${id}@2.svg`) : 'NULL'}, layer_url_3 = ${r.levels.includes(3) ? q(`/cabin/items/${id}@3.svg`) : 'NULL'} WHERE id = ${q(id)};`
	);
}
const mascot = bbox(join(dir, 'mascot.svg'));
console.error(`mascot box ${JSON.stringify(mascot)} suggested z ${suggestedZ('floor', mascot)}`);

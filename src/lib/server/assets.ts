import { asc, eq } from 'drizzle-orm';
import { CANVAS_H, CANVAS_W, isItemKind, type ItemKind, type Sprite } from '#lib/cabin/canvas.js';
import { db, schema } from './db';
import { deleteUpload, storeUpload } from './media';
import { text } from './ngo';

export type AssetFields = {
	name: string;
	description: string;
	price: number;
	requiredMonths: number;
	kind: ItemKind;
	z: number;
	active: boolean;
};

export const LEVELS = [1, 2, 3] as const;

const int = (data: FormData, key: string) => Math.round(Number(data.get(key)));

export function parseAssetForm(data: FormData): AssetFields | { error: string } {
	const name = text(data, 'name');
	const description = text(data, 'description');
	const price = int(data, 'price');
	const requiredMonths = int(data, 'requiredMonths');
	const kind = text(data, 'kind');
	const z = int(data, 'z');
	if (!name || name.length > 40)
		return { error: 'Please give the reward a name (max 40 characters).' };
	if (!description || description.length > 200)
		return { error: 'Please add a short description (max 200 characters).' };
	if (!(price >= 1 && price <= 500)) return { error: 'Price must be between 1 and 500 glimmers.' };
	if (!(requiredMonths >= 1 && requiredMonths <= 36))
		return { error: 'Unlock months must be between 1 and 36.' };
	if (!isItemKind(kind)) return { error: 'Please choose where the item goes.' };
	if (!(z >= 0 && z <= 100_000)) return { error: 'Layer order must be between 0 and 100000.' };
	return {
		name,
		description,
		price,
		requiredMonths,
		kind,
		z,
		active: data.get('active') === 'on'
	};
}

/** Placement of an uploaded sprite (measured and cropped in the browser), checked to fit the canvas. */
function spriteBox(data: FormData, level: number) {
	const [x, y, w, h] = ['x', 'y', 'w', 'h'].map((k) => int(data, `${k}${level}`));
	const ok = x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= CANVAS_W && y + h <= CANVAS_H;
	return ok ? { x, y, w, h } : null;
}

/**
 * Stores the art of the asset form: one sprite per level (level 1 required, levels 2 and 3
 * optional). The browser crops each uploaded room layer to its artwork and sends the sprite with its
 * placement (`layer<n>`, `x<n>`, `y<n>`, `w<n>`, `h<n>`). Keeps the current art for levels without
 * a new upload and honours the "remove" checkboxes.
 */
export async function storeSprites(
	data: FormData,
	ngoId: string,
	current: Sprite[] = []
): Promise<{ sprites: Sprite[]; replaced: string[] } | { error: string }> {
	const byLevel = new Map(current.map((s) => [s.level, s]));
	const uploaded: string[] = [];
	const replaced: string[] = [];
	const fail = async (error: string) => {
		for (const url of uploaded) await deleteUpload(url);
		return { error };
	};
	for (const level of LEVELS) {
		const file = data.get(`layer${level}`);
		const hasFile = file instanceof File && file.size > 0;
		if (hasFile) {
			const box = spriteBox(data, level);
			if (!box) return fail(`Level ${level}: please upload the art again (no placement found).`);
			const stored = await storeUpload(file, `items/${ngoId}`, ['image/png']);
			if (!stored) continue;
			if ('error' in stored) return fail(`Level ${level}: ${stored.error}`);
			uploaded.push(stored.url);
			const old = byLevel.get(level);
			if (old) replaced.push(old.url);
			byLevel.set(level, { level, url: stored.url, ...box });
		} else if (level > 1 && data.get(`removeLayer${level}`) && byLevel.has(level)) {
			replaced.push(byLevel.get(level)!.url);
			byLevel.delete(level);
		}
	}
	if (!byLevel.has(1)) return fail('Please upload the room layer.');
	if (byLevel.has(3) && !byLevel.has(2)) return fail('Level 3 art needs level 2 art as well.');
	return { sprites: [...byLevel.values()].sort((a, b) => a.level - b.level), replaced };
}

/** Replaces an item's sprites with `sprites` and deletes uploads that are no longer used. */
export async function saveSprites(itemId: string, sprites: Sprite[], replaced: string[]) {
	await db.delete(schema.itemSprite).where(eq(schema.itemSprite.itemId, itemId));
	await db
		.insert(schema.itemSprite)
		.values(sprites.map(({ level, url, x, y, w, h }) => ({ itemId, level, url, x, y, w, h })));
	for (const url of replaced) await deleteUpload(url);
}

/** Sprites of one of the NGO's own items. */
export function itemSprites(itemId: string) {
	return db
		.select()
		.from(schema.itemSprite)
		.where(eq(schema.itemSprite.itemId, itemId))
		.orderBy(asc(schema.itemSprite.level));
}

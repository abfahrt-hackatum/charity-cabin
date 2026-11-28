import { CANVAS, isItemKind, type ItemKind } from '#lib/cabin/canvas.js';
import { deleteUpload, storeUpload } from './media';
import { text } from './ngo';

export type AssetFields = {
	name: string;
	description: string;
	price: number;
	requiredMonths: number;
	kind: ItemKind;
	z: number;
	boxX: number;
	boxY: number;
	boxW: number;
	boxH: number;
	active: boolean;
};

const int = (data: FormData, key: string) => Math.round(Number(data.get(key)));

export function parseAssetForm(data: FormData): AssetFields | { error: string } {
	const name = text(data, 'name');
	const description = text(data, 'description');
	const price = int(data, 'price');
	const requiredMonths = int(data, 'requiredMonths');
	const kind = text(data, 'kind');
	const z = int(data, 'z');
	const [boxX, boxY, boxW, boxH] = ['boxX', 'boxY', 'boxW', 'boxH'].map((k) => int(data, k));
	if (!name || name.length > 40)
		return { error: 'Please give the reward a name (max 40 characters).' };
	if (!description || description.length > 200)
		return { error: 'Please add a short description (max 200 characters).' };
	if (!(price >= 1 && price <= 500)) return { error: 'Price must be between 1 and 500 glimmers.' };
	if (!(requiredMonths >= 1 && requiredMonths <= 36))
		return { error: 'Unlock months must be between 1 and 36.' };
	if (!isItemKind(kind)) return { error: 'Please choose where the item goes.' };
	if (!(z >= 0 && z <= 100_000)) return { error: 'Layer order must be between 0 and 100000.' };
	const boxOk =
		boxX >= 0 &&
		boxY >= 0 &&
		boxW > 0 &&
		boxH > 0 &&
		boxX + boxW <= CANVAS &&
		boxY + boxH <= CANVAS;
	if (!boxOk) return { error: 'Could not find the artwork in the layer – please upload it again.' };
	return {
		name,
		description,
		price,
		requiredMonths,
		kind,
		z,
		boxX,
		boxY,
		boxW,
		boxH,
		active: data.get('active') === 'on'
	};
}

/** Rejects PNG layers that are not square (all layers share the room canvas). */
export async function checkLayer(file: FormDataEntryValue | null): Promise<string | null> {
	if (!(file instanceof File) || file.size === 0 || file.type !== 'image/png') return null;
	const head = new DataView(await file.slice(0, 24).arrayBuffer());
	if (head.byteLength < 24) return 'That PNG looks broken.';
	const w = head.getUint32(16);
	const h = head.getUint32(20);
	return w === h ? null : `The layer must be square like the room canvas (got ${w} × ${h} px).`;
}

/**
 * Handles the optional upgrade layers (levels 2 and 3) of the asset form: uploads new files,
 * honours "remove" checkboxes and keeps the current art otherwise.
 */
export async function storeLevelLayers(
	data: FormData,
	ngoId: string,
	current: { layerUrl2: string | null; layerUrl3: string | null } = {
		layerUrl2: null,
		layerUrl3: null
	}
): Promise<{ layerUrl2: string | null; layerUrl3: string | null } | { error: string }> {
	const result = { ...current };
	const uploaded: string[] = [];
	const replaced: (string | null)[] = [];
	for (const level of [2, 3] as const) {
		const key = level === 2 ? 'layerUrl2' : 'layerUrl3';
		const file = data.get(`layer${level}`);
		const problem = await checkLayer(file);
		if (problem) return cleanup(uploaded, `Level ${level}: ${problem}`);
		const stored = await storeUpload(file, `items/${ngoId}`, ['image/png', 'image/svg+xml']);
		if (stored && 'error' in stored) return cleanup(uploaded, `Level ${level}: ${stored.error}`);
		if (stored) {
			uploaded.push(stored.url);
			replaced.push(result[key]);
			result[key] = stored.url;
		} else if (data.get(`removeLayer${level}`)) {
			replaced.push(result[key]);
			result[key] = null;
		}
	}
	if (result.layerUrl3 && !result.layerUrl2)
		return cleanup(uploaded, 'Level 3 art needs level 2 art as well.');
	for (const url of replaced) await deleteUpload(url);
	return result;
}

async function cleanup(uploaded: string[], error: string) {
	for (const url of uploaded) await deleteUpload(url);
	return { error };
}

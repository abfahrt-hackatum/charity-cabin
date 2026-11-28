<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import Room from '#lib/components/Room.svelte';
	import {
		CANVAS,
		ITEM_KINDS,
		suggestedZ,
		type Box,
		type ItemKind,
		type Layer
	} from '#lib/cabin/canvas.js';

	type Asset = {
		id: string;
		name: string;
		description: string;
		price: number;
		requiredMonths: number | null;
		kind: ItemKind;
		z: number;
		boxX: number;
		boxY: number;
		boxW: number;
		boxH: number;
		layerUrl: string;
		layerUrl2: string | null;
		layerUrl3: string | null;
		thumbUrl: string | null;
		active: boolean;
	};
	let {
		asset,
		catalog,
		error
	}: {
		asset?: Asset;
		/** All catalog layers, drawn faded in the preview so overlaps are visible. */
		catalog: Layer[];
		error?: string;
	} = $props();

	let kind = $derived<ItemKind>(asset?.kind ?? 'floor');
	const assetBox = $derived<Box | null>(
		asset ? { x: asset.boxX, y: asset.boxY, w: asset.boxW, h: asset.boxH } : null
	);
	/** Boxes measured from layers picked in this form, by level. */
	let measured = $state<Record<number, Box>>({});
	/** Level-1 artwork (used for the suggested layer order and the preview outline). */
	const baseBox = $derived(measured[1] ?? assetBox);
	/** Stored box: covers every level, so highlights and thumbnails fit all of them. */
	const box = $derived.by(() => {
		const boxes = [measured[1] ?? assetBox, measured[2], measured[3]].filter((b): b is Box => !!b);
		if (!boxes.length) return null;
		const x = Math.min(...boxes.map((b) => b.x));
		const y = Math.min(...boxes.map((b) => b.y));
		return {
			x,
			y,
			w: Math.max(...boxes.map((b) => b.x + b.w)) - x,
			h: Math.max(...boxes.map((b) => b.y + b.h)) - y
		};
	});
	let z = $derived(asset?.z ?? 10000);
	let zTouched = $state(false);
	let previewUrl = $state<string | null>(null);
	let layerProblem = $state<string | null>(null);
	let busy = $state(false);

	$effect(() => {
		const url = previewUrl;
		return () => {
			if (url) URL.revokeObjectURL(url);
		};
	});

	const layerUrl = $derived(previewUrl ?? asset?.layerUrl ?? null);
	const layers = $derived.by(() => {
		const others = catalog.filter((l) => l.id !== asset?.id);
		if (!layerUrl || !box) return others;
		return [...others, { id: '__new', url: layerUrl, name: 'New reward', z, box }];
	});
	const faded = $derived(catalog.map((l) => l.id).filter((id) => id !== asset?.id));

	function suggest() {
		if (baseBox && !zTouched) z = suggestedZ(kind, baseBox);
	}

	/** Finds the bounding box of the non-transparent pixels, in canvas units. */
	async function measure(file: File) {
		const img = new Image();
		img.src = URL.createObjectURL(file);
		await img.decode();
		const size = 500;
		const c = document.createElement('canvas');
		c.width = c.height = size;
		const ctx = c.getContext('2d', { willReadFrequently: true });
		URL.revokeObjectURL(img.src);
		if (!ctx) return null;
		ctx.drawImage(img, 0, 0, size, size);
		const { data } = ctx.getImageData(0, 0, size, size);
		let [x0, y0, x1, y1] = [size, size, -1, -1];
		for (let y = 0; y < size; y++)
			for (let x = 0; x < size; x++)
				if (data[(y * size + x) * 4 + 3] > 8) {
					if (x < x0) x0 = x;
					if (x > x1) x1 = x;
					if (y < y0) y0 = y;
					if (y > y1) y1 = y;
				}
		if (x1 < 0) return null;
		const f = CANVAS / size;
		return {
			x: Math.floor(x0 * f),
			y: Math.floor(y0 * f),
			w: Math.ceil((x1 - x0 + 1) * f),
			h: Math.ceil((y1 - y0 + 1) * f)
		};
	}

	async function onLayer(level: 1 | 2 | 3, e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		layerProblem = null;
		if (level === 1) previewUrl = file ? URL.createObjectURL(file) : null;
		if (!file) {
			delete measured[level];
			return;
		}
		const m = await measure(file).catch(() => null);
		if (!m) {
			layerProblem =
				'The image looks empty – it needs visible artwork on a transparent background.';
			return;
		}
		measured[level] = m;
		if (level === 1) suggest();
	}
</script>

<form
	method="POST"
	action="?/save"
	enctype="multipart/form-data"
	class="flex flex-col gap-4"
	use:enhance={() => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	}}
>
	<div class="overflow-hidden card p-1">
		<Room {layers} {faded} outline={baseBox} />
		<p class="px-3 pb-2 text-center text-xs text-mocha">
			Preview: your reward at full colour, the rest of the shop faded. Overlapping is fine – the
			layer order decides what is in front.
		</p>
	</div>

	<label class="flex flex-col gap-1.5 font-bold">
		Name
		<input
			name="name"
			required
			maxlength="40"
			value={asset?.name ?? ''}
			placeholder="e.g. Panda bean bag"
		/>
	</label>
	<label class="flex flex-col gap-1.5 font-bold">
		Description
		<textarea name="description" required maxlength="200" rows="2"
			>{asset?.description ?? ''}</textarea
		>
	</label>
	<div class="grid grid-cols-2 gap-3">
		<label class="flex flex-col gap-1.5 font-bold">
			Unlocks after
			<span class="flex items-center gap-2">
				<input
					name="requiredMonths"
					type="number"
					min="1"
					max="36"
					required
					value={asset?.requiredMonths ?? 5}
					class="w-full"
				/>
				<span class="font-normal text-mocha">months</span>
			</span>
		</label>
		<label class="flex flex-col gap-1.5 font-bold">
			Price
			<span class="flex items-center gap-2">
				<input
					name="price"
					type="number"
					min="1"
					max="500"
					required
					value={asset?.price ?? 30}
					class="w-full"
				/>
				<span class="font-normal text-mocha">glimmers</span>
			</span>
		</label>
	</div>

	<div class="flex flex-col gap-1.5">
		<span class="font-bold">Room layer {asset ? '(upload to replace)' : ''}</span>
		<span class="text-sm text-mocha">
			A transparent PNG or SVG, {CANVAS} × {CANVAS} px, with the item drawn at its own spot in the room.
		</span>
		<input
			type="file"
			name="layer"
			accept="image/png,image/svg+xml"
			required={!asset}
			class="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-tile file:px-4 file:py-2 file:font-bold"
			onchange={(e) => onLayer(1, e)}
		/>
		{#if layerProblem}<p class="text-sm font-bold text-clay" role="alert">{layerProblem}</p>{/if}
	</div>
	<fieldset class="flex flex-col gap-2 rounded-card border-2 border-dashed border-line p-3">
		<legend class="px-1 font-bold">
			Upgrade levels <span class="font-normal text-mocha">(optional)</span>
		</legend>
		<p class="text-sm text-mocha">
			Supporters can upgrade the item twice. Each level is its own layer at the same spot (e.g. the
			item with extra details). Without these files the item has no upgrades.
		</p>
		{#each [2, 3] as const as level (level)}
			{@const current = level === 2 ? asset?.layerUrl2 : asset?.layerUrl3}
			<label class="flex flex-col gap-1 text-sm font-bold">
				Level {level} layer {current ? '(upload to replace)' : ''}
				<input
					type="file"
					name="layer{level}"
					accept="image/png,image/svg+xml"
					class="text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-tile file:px-4 file:py-2 file:font-bold"
					onchange={(e) => onLayer(level, e)}
				/>
			</label>
			{#if current}
				<label class="flex items-center gap-2 text-sm">
					<input type="checkbox" name="removeLayer{level}" class="rounded" /> Remove level {level}
					art
				</label>
			{/if}
		{/each}
	</fieldset>
	{#if box}
		<input type="hidden" name="boxX" value={box.x} />
		<input type="hidden" name="boxY" value={box.y} />
		<input type="hidden" name="boxW" value={box.w} />
		<input type="hidden" name="boxH" value={box.h} />
	{/if}

	<div class="grid grid-cols-[1fr_7rem] gap-3">
		<label class="flex flex-col gap-1.5 font-bold">
			Placement
			<select name="kind" bind:value={kind} onchange={suggest}>
				{#each ITEM_KINDS as k (k.id)}
					<option value={k.id}>{k.label}</option>
				{/each}
			</select>
		</label>
		<label class="flex flex-col gap-1.5 font-bold">
			Layer order
			<input
				name="z"
				type="number"
				min="0"
				max="100000"
				required
				bind:value={z}
				oninput={() => (zTouched = true)}
			/>
		</label>
	</div>
	<p class="-mt-2 text-sm text-mocha">
		Higher numbers are drawn in front. The suggestion puts wall items behind rugs, rugs behind
		furniture, and things closer to the viewer in front.
		{#if baseBox && zTouched}
			<button
				type="button"
				class="font-bold text-clay"
				onclick={() => ((zTouched = false), suggest())}
			>
				Use suggestion ({suggestedZ(kind, baseBox)})
			</button>
		{/if}
	</p>

	<div class="flex flex-col gap-1.5">
		<span class="font-bold">
			Shop thumbnail <span class="font-normal text-mocha">(optional)</span>
		</span>
		<span class="text-sm text-mocha">Without one, the shop crops the room layer to the item.</span>
		{#if asset?.thumbUrl}
			<label class="flex items-center gap-2 text-sm">
				<input type="checkbox" name="removeThumb" class="rounded" /> Remove current thumbnail
			</label>
		{/if}
		<input
			type="file"
			name="thumb"
			accept="image/png,image/svg+xml,image/webp"
			class="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-tile file:px-4 file:py-2 file:font-bold"
		/>
	</div>
	<label class="flex items-center gap-2 font-bold">
		<input
			type="checkbox"
			name="active"
			checked={asset?.active ?? true}
			class="rounded text-clay"
		/>
		Show in supporters’ shop
	</label>

	{#if error}<p class="font-bold text-clay" role="alert">{error}</p>{/if}
	<Button type="submit" block disabled={busy || !!layerProblem}>
		{asset ? 'Save reward' : 'Create reward'}
	</Button>
</form>

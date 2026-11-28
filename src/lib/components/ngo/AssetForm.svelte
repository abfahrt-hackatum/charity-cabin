<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '#lib/components/Button.svelte';
	import Room from '#lib/components/Room.svelte';
	import {
		CANVAS_H,
		CANVAS_W,
		ITEM_KINDS,
		suggestedZ,
		type Box,
		type ItemKind,
		type Layer,
		type Sprite
	} from '#lib/cabin/canvas.js';

	type Asset = {
		id: string;
		name: string;
		description: string;
		price: number;
		requiredMonths: number | null;
		kind: ItemKind;
		z: number;
		sprites: Sprite[];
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
	/** Art picked in this form, by level: the cropped sprite (preview URL) and its placement. */
	let picked = $state<Record<number, { url: string; box: Box }>>({});
	const current = $derived(asset?.sprites.find((s) => s.level === 1));
	/** Level-1 art (preview, outline and suggested layer order). */
	const base = $derived(
		picked[1] ??
			(current
				? { url: current.url, box: { x: current.x, y: current.y, w: current.w, h: current.h } }
				: null)
	);
	let z = $derived(asset?.z ?? 10000);
	let zTouched = $state(false);
	let layerProblem = $state<string | null>(null);
	let busy = $state(false);

	$effect(() => {
		const urls = Object.values(picked).map((p) => p.url);
		return () => urls.forEach((u) => URL.revokeObjectURL(u));
	});

	const layers = $derived.by(() => {
		const others = catalog.filter((l) => l.id !== asset?.id);
		if (!base) return others;
		return [...others, { id: '__new', name: 'New reward', z, ...base }];
	});
	const faded = $derived(catalog.map((l) => l.id).filter((id) => id !== asset?.id));

	function suggest() {
		if (base && !zTouched) z = suggestedZ(kind, base.box);
	}

	/**
	 * Crops a room layer (drawn on the whole room canvas) to its artwork: returns the sprite as a
	 * PNG and its placement in canvas px. Uploads may be any size with the canvas' aspect ratio.
	 */
	async function crop(file: File) {
		const img = new Image();
		img.src = URL.createObjectURL(file);
		try {
			await img.decode();
		} finally {
			URL.revokeObjectURL(img.src);
		}
		const ratio = img.naturalWidth / img.naturalHeight;
		if (Math.abs(ratio / (CANVAS_W / CANVAS_H) - 1) > 0.02)
			return {
				problem: `The layer must have the room canvas’ size (${CANVAS_W} × ${CANVAS_H} px).`
			};
		// work in canvas px, whatever the upload's resolution
		const full = document.createElement('canvas');
		full.width = CANVAS_W;
		full.height = CANVAS_H;
		const ctx = full.getContext('2d', { willReadFrequently: true });
		if (!ctx) return { problem: 'Your browser can’t read this image.' };
		ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
		const { data } = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
		let [x0, y0, x1, y1] = [CANVAS_W, CANVAS_H, -1, -1];
		for (let y = 0; y < CANVAS_H; y++)
			for (let x = 0; x < CANVAS_W; x++)
				if (data[(y * CANVAS_W + x) * 4 + 3] > 8) {
					if (x < x0) x0 = x;
					if (x > x1) x1 = x;
					if (y < y0) y0 = y;
					if (y > y1) y1 = y;
				}
		if (x1 < 0)
			return {
				problem: 'The image looks empty – it needs visible artwork on a transparent background.'
			};
		const box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
		const out = document.createElement('canvas');
		out.width = box.w;
		out.height = box.h;
		out.getContext('2d')?.drawImage(full, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
		const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png'));
		if (!blob) return { problem: 'Your browser can’t read this image.' };
		return { box, sprite: new File([blob], 'sprite.png', { type: 'image/png' }) };
	}

	async function onLayer(level: 1 | 2 | 3, e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		const file = input.files?.[0];
		layerProblem = null;
		delete picked[level];
		if (!file) return;
		const result = await crop(file).catch(() => ({
			problem: 'Your browser can’t read this image.'
		}));
		if ('problem' in result) {
			layerProblem = result.problem ?? null;
			input.value = '';
			return;
		}
		// upload the cropped sprite instead of the whole layer
		const files = new DataTransfer();
		files.items.add(result.sprite);
		input.files = files.files;
		picked[level] = { url: URL.createObjectURL(result.sprite), box: result.box };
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
		<Room {layers} {faded} outline={base?.box} />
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
			A transparent PNG or SVG of the whole room canvas ({CANVAS_W} × {CANVAS_H} px) with the item drawn
			at its own spot. Only the artwork is uploaded.
		</span>
		<input
			type="file"
			name="layer1"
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
			Supporters can upgrade the item twice. Each level is its own room layer (e.g. the item with
			extra details; it may be bigger). Without these files the item has no upgrades.
		</p>
		{#each [2, 3] as const as level (level)}
			{@const existing = asset?.sprites.some((sp) => sp.level === level)}
			<label class="flex flex-col gap-1 text-sm font-bold">
				Level {level} layer {existing ? '(upload to replace)' : ''}
				<input
					type="file"
					name="layer{level}"
					accept="image/png,image/svg+xml"
					class="text-sm font-normal file:mr-3 file:rounded-full file:border-0 file:bg-tile file:px-4 file:py-2 file:font-bold"
					onchange={(e) => onLayer(level, e)}
				/>
			</label>
			{#if existing}
				<label class="flex items-center gap-2 text-sm">
					<input type="checkbox" name="removeLayer{level}" class="rounded" /> Remove level {level}
					art
				</label>
			{/if}
		{/each}
	</fieldset>
	{#each Object.entries(picked) as [level, p] (level)}
		<input type="hidden" name="x{level}" value={p.box.x} />
		<input type="hidden" name="y{level}" value={p.box.y} />
		<input type="hidden" name="w{level}" value={p.box.w} />
		<input type="hidden" name="h{level}" value={p.box.h} />
	{/each}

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
		{#if base && zTouched}
			<button
				type="button"
				class="font-bold text-clay"
				onclick={() => ((zTouched = false), suggest())}
			>
				Use suggestion ({suggestedZ(kind, base.box)})
			</button>
		{/if}
	</p>

	<div class="flex flex-col gap-1.5">
		<span class="font-bold">
			Shop thumbnail <span class="font-normal text-mocha">(optional)</span>
		</span>
		<span class="text-sm text-mocha">Without one, the shop shows the level-1 artwork.</span>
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

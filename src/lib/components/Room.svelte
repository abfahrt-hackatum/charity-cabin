<script lang="ts">
	import {
		CANVAS_H,
		CANVAS_W,
		PLATTER,
		ROOM_BASE_URL,
		ROOM_BOX,
		boxStyle,
		mochiLayer,
		BED_ID,
		LEFT_WALL_SKEW,
		LIGHT_SWITCH,
		type Box,
		type Layer,
		type RoomFx
	} from '#lib/cabin/canvas.js';
	import { tick, untrack } from 'svelte';
	import { scale } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import Glimmer from './Glimmer.svelte';
	import Mochi from './Mochi.svelte';
	import NightLight from './NightLight.svelte';
	import UpgradeBadge from './UpgradeBadge.svelte';
	import Vinyl from './Vinyl.svelte';
	import ZoomPan from './ZoomPan.svelte';

	let {
		layers,
		zoomable = false,
		highlight,
		outline,
		faded = [],
		onselect,
		selected = null,
		budget,
		fx = null,
		initialZoom = 1.4,
		night = false,
		onlightswitch
	}: {
		/** Item layers to draw (any order; sorted by z). */
		layers: Layer[];
		/** Fullscreen pinch/drag zoom; otherwise a static view of the whole room. */
		zoomable?: boolean;
		/** Item id the zoomable view glides to (once its art is drawn). */
		highlight?: string | null;
		/** Box to outline (shop preview). */
		outline?: Box | null;
		/** Item ids drawn semi-transparent (NGO preview of the full catalog). */
		faded?: string[];
		/** Tap on an item (or on its upgrade badge); null when tapping empty space. */
		onselect?: (id: string | null) => void;
		/** Item whose sheet is open (for aria-expanded on its badge). */
		selected?: string | null;
		/** Glimmers the user can spend: badges only show for upgrades they can afford. */
		budget?: number;
		/** One-off animation for a just placed or upgraded item (plays after the camera glide). */
		fx?: RoomFx | null;
		/** Zoomable view: zoom level to start at (1 = whole room). */
		initialZoom?: number;
		/** Night: the room is dark, lit warmly by the fireplace, lamps and candle. */
		night?: boolean;
		/** Tap on the light switch on the wall (shown only with this): turns the room lights on / off. */
		onlightswitch?: () => void;
	} = $props();

	// --- placement / upgrade animation ---
	// Sequence: every layer decoded → the camera glides to the item → on landing (`play`) the
	// item drops in / its old look bursts into the new one. Everything that moves is an
	// item-sized copy (transform, opacity, cheap filters), so it stays smooth on a phone.
	/**
	 * The running animation; `play` once the camera has landed. Cleared when it is over. `box`
	 * covers the item's new art and (for upgrades) its previous art, which can differ in size.
	 */
	let celebrate = $state<{
		fx: RoomFx;
		box: Box;
		art: Box;
		url: string;
		play: boolean;
	} | null>(null);
	/** Where the camera glides to (a fresh object each time, so ZoomPan always goes). */
	let focusBox = $state<Box | null>(null);
	/** Canvas px around the item inside its copy, so squash, glow and pop are not clipped. */
	const PAD = 60;
	const pctX = (n: number) => `${(n / CANVAS_W) * 100}%`;
	const pctY = (n: number) => `${(n / CANVAS_H) * 100}%`;
	const union = (a: Box, b: Box): Box => {
		const x = Math.min(a.x, b.x);
		const y = Math.min(a.y, b.y);
		return {
			x,
			y,
			w: Math.max(a.x + a.w, b.x + b.w) - x,
			h: Math.max(a.y + a.h, b.y + b.h) - y
		};
	};
	const frame = () => new Promise((r) => requestAnimationFrame(r));

	$effect(() => {
		const next = fx;
		const id = next?.id ?? highlight;
		if (!id) {
			celebrate = null;
			return;
		}
		const layer = untrack(() => layers.find((l) => l.id === id));
		if (!layer) return;
		let cancelled = false;
		celebrate = next
			? {
					fx: next,
					box: next.kind === 'upgrade' ? union(layer.box, next.from.box) : layer.box,
					art: layer.box,
					url: layer.url,
					play: false
				}
			: null;
		void (async () => {
			await tick();
			// all art (incl. new upgrade art and the copies) decoded, then two calm frames
			const all = untrack(() => Object.values(imgs)).filter(Boolean);
			await Promise.all(all.map((img) => img.decode().catch(() => {})));
			await frame();
			await frame();
			if (cancelled) return;
			if (zoomable) focusBox = { ...layer.box };
			else land();
		})();
		return () => {
			cancelled = true;
		};
	});

	function land() {
		if (!celebrate) return;
		celebrate = prefersReducedMotion.current ? null : { ...celebrate, play: true };
	}

	/** Places a sprite drawn at `art` inside the padded box `b`, so it lines up with the room. */
	function placeIn(b: Box, art: Box) {
		const w = b.w + 2 * PAD;
		const h = b.h + 2 * PAD;
		return `width:${(art.w / w) * 100}%;height:${(art.h / h) * 100}%;left:${((art.x - b.x + PAD) / w) * 100}%;top:${((art.y - b.y + PAD) / h) * 100}%`;
	}
	/** Sparkles: all around for an upgrade, a fountain upwards when an item lands. */
	const sparks = $derived(
		Array.from({ length: 10 }, (_, i) => {
			const up = celebrate?.fx.kind === 'place';
			const a = up ? -165 + i * 16.5 + (i % 2) * 5 : i * 36 + (i % 3) * 9;
			return { a, r: 58 + ((i * 37) % 46), size: 12 + ((i * 5) % 9), d: (i % 4) * 40 };
		})
	);

	/** Items whose next upgrade is ready (and affordable) get an upgrade badge. */
	const upgradable = $derived(
		layers.filter(
			(l) => l.upgrade?.next?.ready && (budget == null || l.upgrade.next.cost <= budget)
		)
	);

	/** Night fades in and out (instantly with prefers-reduced-motion). */
	const nightFade = $derived(prefersReducedMotion.current ? 0 : 700);

	/** Mochi (taps on it make it bounce instead of selecting an item). */
	let mochiRef = $state<{ tapAt: (x: number, y: number) => boolean }>();
	/** Mochi's resting spot: on the bed, or on the floor without one (Mochi itself wanders). */
	const mochi = $derived(mochiLayer(layers));

	/** Badge spot: the centre of the item, or below Mochi when Mochi sits on that spot. */
	function badgeAt(b: Box) {
		const x = b.x + b.w / 2;
		const y = b.y + b.h / 2;
		const m = mochi.box;
		const covered = x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h;
		const below = b.y + b.h - (m.y + m.h);
		return { x, y: covered && below > 0 ? m.y + m.h + below / 2 : y };
	}

	// --- tap → item: topmost layer whose box contains the point and whose pixel there is opaque ---
	const imgs: Record<string, HTMLImageElement> = $state({});
	let probe: CanvasRenderingContext2D | null = null;

	/** Whether the sprite drawn at `b` has a visible pixel at canvas point (x, y). */
	function opaqueAt(img: HTMLImageElement | undefined, b: Box, x: number, y: number) {
		if (!img?.complete || !img.naturalWidth) return true; // can't tell: trust the box
		probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
		if (!probe) return true;
		const fx = img.naturalWidth / b.w;
		const fy = img.naturalHeight / b.h;
		probe.clearRect(0, 0, 1, 1);
		probe.drawImage(
			img,
			(x - b.x - 2) * fx,
			(y - b.y - 2) * fy,
			Math.max(1, 4 * fx),
			Math.max(1, 4 * fy),
			0,
			0,
			1,
			1
		);
		return probe.getImageData(0, 0, 1, 1).data[3] > 20;
	}

	function hit(x: number, y: number) {
		const inside = (b: Box) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
		const candidates = [...layers].sort((a, b) => b.z - a.z).filter((l) => inside(l.box));
		return candidates.find((l) => opaqueAt(imgs[l.id], l.box, x, y)) ?? null;
	}

	/**
	 * Drawn in z order. Layers also get z-index 2 × z, so Mochi can slip between them (odd
	 * z-index) as it wanders without being moved around in the DOM.
	 */
	const stack = $derived([...layers].sort((a, b) => a.z - b.z));
	const label = $derived(
		layers.length ? `Your cabin with ${layers.map((l) => l.name).join(', ')}` : 'Your empty cabin'
	);
</script>

{#snippet scene()}
	<div class="absolute inset-0 isolate" role="img" aria-label={label}>
		<img src={ROOM_BASE_URL} alt="" class="absolute inset-0 h-full w-full" draggable="false" />
		{#each stack as layer (layer.id)}
			{@const fxHere = celebrate?.fx.id === layer.id ? celebrate : null}
			<img
				bind:this={imgs[layer.id]}
				src={layer.url}
				alt=""
				draggable="false"
				style="{boxStyle(layer.box)};z-index:{2 * layer.z}"
				class={[
					'pointer-events-none absolute max-w-none',
					fxHere && 'invisible',
					faded.includes(layer.id) && 'opacity-35'
				]}
			/>
			{#if fxHere}
				{@const b = fxHere.box}
				{@const art = fxHere.art}
				<!-- item-sized stand-in for the layer while it animates (the layer itself is hidden) -->
				<div
					class={[
						'fx pointer-events-none absolute overflow-hidden',
						`fx-${fxHere.fx.kind}`,
						fxHere.play && 'play'
					]}
					style="{boxStyle(b, PAD)};z-index:{2 * layer.z}"
				>
					{#if fxHere.fx.kind === 'upgrade'}
						<!-- the previous level's art charges up and bursts away -->
						<img
							bind:this={imgs.__fxOld}
							src={fxHere.fx.from.url}
							alt=""
							draggable="false"
							class="old absolute max-w-none"
							style={placeIn(b, fxHere.fx.from.box)}
						/>
					{/if}
					<img
						bind:this={imgs.__fxArt}
						src={fxHere.url}
						alt=""
						draggable="false"
						class="art absolute max-w-none"
						style={placeIn(b, art)}
					/>
					<!-- warm glow: a pre-drawn shadow that only fades in and out -->
					<img
						src={fxHere.url}
						alt=""
						draggable="false"
						class="halo absolute max-w-none"
						style={placeIn(b, art)}
						onanimationend={() => (celebrate = null)}
					/>
				</div>
			{/if}
			{#if layer.vinyl}
				<!-- the vinyl lies on the record player's platter: a disc squashed into its ellipse -->
				<div
					class="pointer-events-none absolute"
					style:left={pctX(PLATTER.cx - PLATTER.rx)}
					style:top={pctY(PLATTER.cy - PLATTER.rx)}
					style:width={pctX(2 * PLATTER.rx)}
					style:height={pctY(2 * PLATTER.rx)}
					style:transform="scaleY({PLATTER.ry / PLATTER.rx})"
					style:z-index={2 * layer.z}
				>
					<Vinyl vinyl={layer.vinyl} spinning class="h-full w-full" />
				</div>
			{/if}
		{/each}
		<Mochi
			bind:this={mochiRef}
			{layers}
			sleepy={night}
			bedArriving={celebrate?.fx.kind === 'place' && celebrate.fx.id === BED_ID && !celebrate.play}
		/>
		{#if night}
			<NightLight {layers} {imgs} duration={nightFade} />
		{/if}
		{#if onlightswitch}
			{@const sw = LIGHT_SWITCH}
			<!-- the light switch on the wall: raised end of the rocker at the top = lights on -->
			<div
				class="light-switch absolute"
				style={boxStyle(sw)}
				style:transform="skewY({LEFT_WALL_SKEW}rad)"
			>
				<!-- drawn in the wall's plane: depth goes down-right (towards the room), so the
				     plate's top and left edges show, like the fireplace's -->
				<svg viewBox="0 0 38 58" class="h-full w-full overflow-visible" aria-hidden="true">
					<rect x="5" y="6" width="30" height="48" rx="7" fill="#8b5a36" opacity="0.1" />
					<!-- plate thickness -->
					<rect
						x="2"
						y="2"
						width="28"
						height="46"
						rx="6"
						fill="#ddb991"
						stroke="#b98a62"
						stroke-width="1.6"
					/>
					{#each [1, 2, 3] as d (d)}
						<rect x={2 + d} y={2 + d} width="28" height="46" rx="6" fill="#ddb991" />
					{/each}
					<!-- front of the plate, with a little light on its top edge -->
					<rect
						x="6"
						y="6"
						width="28"
						height="46"
						rx="6"
						fill="#fbe9d4"
						stroke="#b98a62"
						stroke-width="1.6"
					/>
					<path d="M10 7.6h20" stroke="#fffaf2" stroke-width="1.2" stroke-linecap="round" />
					<!-- recess for the rocker -->
					<rect
						x="13"
						y="17"
						width="14"
						height="24"
						rx="3"
						fill="#d4ad82"
						stroke="#b98a62"
						stroke-width="1.3"
					/>
					<!-- the rocker: a small block standing out of the recess -->
					{#each [1, 2] as d (d)}
						<rect x={13.6 + d} y={17.6 + d} width="12.8" height="22.8" rx="2.6" fill="#e6c49b" />
					{/each}
					<!-- its raised end catches the light: top when on, bottom when off -->
					<rect
						class="rocker-face"
						x="16.6"
						y="20.6"
						width="12.8"
						height="11.4"
						rx="2.2"
						style:fill={night ? '#ecd0aa' : '#fffaf2'}
					/>
					<rect
						class="rocker-face"
						x="16.6"
						y="32"
						width="12.8"
						height="11.4"
						rx="2.2"
						style:fill={night ? '#fffaf2' : '#ecd0aa'}
					/>
					<rect
						x="16.6"
						y="20.6"
						width="12.8"
						height="22.8"
						rx="2.6"
						fill="none"
						stroke="#b98a62"
						stroke-width="1.2"
					/>
					<path d="M17.4 32h11.2" stroke="#c9a27c" stroke-width="1" />
				</svg>
				<!-- a larger tap target than the small plate (ZoomPan leaves taps on buttons alone) -->
				<button
					type="button"
					role="switch"
					aria-checked={!night}
					aria-label="Room lights"
					class="absolute -inset-x-[60%] -inset-y-[30%] cursor-pointer rounded-[30%] focus-visible:outline-4 focus-visible:outline-clay"
					onclick={onlightswitch}
				></button>
			</div>
			{#if night}
				<!-- small amber indicator so the switch can be found in the dark -->
				<span
					class="switch-glow pointer-events-none absolute"
					style:left={pctX(sw.x + 23)}
					style:top={pctY(sw.y + 36)}
					transition:scale={{ duration: nightFade, start: 0.4 }}
				></span>
			{/if}
		{/if}
		{#if outline}
			<div
				class="pointer-events-none absolute z-[100000] animate-pulse rounded-[1%] border-clay"
				style="{boxStyle(outline, 12)};border-width:{CANVAS_W * 0.003}px;border-style:solid"
			></div>
		{/if}
	</div>
	{#if celebrate?.play}
		{@const fx = celebrate.fx}
		{@const b = celebrate.art}
		<div
			class={['fx-burst pointer-events-none absolute', `fx-burst-${fx.kind}`]}
			style:left={pctX(b.x + b.w / 2)}
			style:top={pctY(fx.kind === 'place' ? b.y + b.h * 0.8 : b.y + b.h / 2)}
			aria-hidden="true"
		>
			{#if fx.kind === 'upgrade'}
				<span class="ring"></span>
			{:else}
				{#each [-1, 1] as side (side)}
					{#each [0, 1, 2] as j (j)}
						<span class="puff" style:--side={side} style:--j={j}></span>
					{/each}
				{/each}
			{/if}
			{#each sparks as s, i (i)}
				<span class="spark" style:--a="{s.a}deg" style:--r="{s.r}px" style:--sd="{s.d}ms">
					<Glimmer size={s.size} />
				</span>
			{/each}
			{#if fx.kind === 'upgrade'}
				<span class="level font-heading">Level {fx.level}</span>
			{/if}
		</div>
	{/if}
	{#if onselect}
		{#each upgradable as l, i (l.id)}
			<button
				type="button"
				class="upgrade-badge absolute"
				style:left={pctX(badgeAt(l.box).x)}
				style:top={pctY(badgeAt(l.box).y)}
				aria-label="Upgrade {l.name} to level {l.upgrade?.next?.level}"
				title="Upgrade ready"
				aria-expanded={selected === l.id}
				onclick={() => onselect(l.id)}
			>
				<UpgradeBadge delay={(i * 0.9) % 2.8} />
			</button>
		{/each}
	{/if}
{/snippet}

{#if zoomable}
	<ZoomPan
		room={ROOM_BOX}
		{initialZoom}
		focus={focusBox}
		onfocused={land}
		ontap={onselect
			? (x: number, y: number) => {
					if (!mochiRef?.tapAt(x, y)) onselect(hit(x, y)?.id ?? null);
				}
			: undefined}
	>
		{@render scene()}
	</ZoomPan>
{:else}
	<!-- static: crop the canvas to the room area -->
	<div class="relative w-full overflow-hidden" style:aspect-ratio="{ROOM_BOX.w} / {ROOM_BOX.h}">
		<div
			class="absolute"
			style:width="{(CANVAS_W / ROOM_BOX.w) * 100}%"
			style:height="{(CANVAS_H / ROOM_BOX.h) * 100}%"
			style:left="{(-ROOM_BOX.x / ROOM_BOX.w) * 100}%"
			style:top="{(-ROOM_BOX.y / ROOM_BOX.h) * 100}%"
		>
			{@render scene()}
		</div>
	</div>
{/if}

<style>
	/* the badge keeps a constant on-screen size at any zoom */
	.upgrade-badge {
		display: block;
		padding: 4px;
		/* centred on the item, so it's clear which item it belongs to in a crowded room */
		transform: translate(-50%, -50%) scale(calc(1 / var(--zoom, 1)));
		transform-origin: 50% 50%;
		transition: opacity 250ms ease;
		-webkit-tap-highlight-color: transparent;
	}

	/* --- the animating stand-in (see `celebrate`) --- */
	.fx {
		will-change: transform;
		transform-origin: 50% 100%;
	}
	/* squash & stretch around the item's foot */
	.old,
	.art {
		transform-origin: 50% 100%;
	}
	/* before the camera lands: a new item is not there yet, an upgraded one shows its old look */
	.fx:not(.play) .art,
	.halo {
		opacity: 0;
	}
	.halo {
		filter: drop-shadow(0 0 14px rgb(242 181 68 / 0.95)) brightness(1.08);
	}
	.play .halo {
		animation: halo 1.1s ease-in-out var(--halo-at) 2;
	}
	@keyframes halo {
		50% {
			opacity: 1;
		}
	}

	/* --- placement: the item drops in, lands with a squash, a puff of dust and sparkles --- */
	.fx-place {
		--halo-at: 0.75s;
	}
	.fx-place.play {
		animation: land 0.85s cubic-bezier(0.3, 0, 0.4, 1) both;
	}
	@keyframes land {
		0% {
			opacity: 0;
			transform: translateY(-45%) scale(0.92, 1.06);
		}
		35% {
			opacity: 1;
			transform: translateY(0) scale(0.96, 1.05);
		}
		48% {
			transform: scale(1.08, 0.88);
		}
		64% {
			transform: scale(0.96, 1.05);
		}
		80% {
			transform: scale(1.02, 0.98);
		}
		100% {
			transform: none;
		}
	}

	/* --- upgrade: old art wobbles and charges up, flashes away; new art pops in and settles --- */
	.fx-upgrade {
		--halo-at: 1.45s;
	}
	.play .old {
		animation: charge 0.75s ease-in both;
	}
	@keyframes charge {
		0% {
			transform: none;
			filter: brightness(1);
		}
		20% {
			transform: scale(1.05, 0.93);
		}
		40% {
			transform: scale(0.96, 1.05);
			filter: brightness(1.25);
		}
		58% {
			transform: scale(1.04, 0.95);
			filter: brightness(1.6);
		}
		80% {
			opacity: 1;
			transform: scale(1.1);
			filter: brightness(2.4) saturate(0.6);
		}
		100% {
			opacity: 0;
			transform: scale(1.18);
			filter: brightness(2.6) saturate(0.4);
		}
	}
	.fx-upgrade.play .art {
		animation: reveal 0.95s cubic-bezier(0.3, 0, 0.3, 1) 0.6s both;
	}
	@keyframes reveal {
		0% {
			opacity: 0;
			transform: scale(0.82);
			filter: brightness(2.4) saturate(0.5);
		}
		22% {
			opacity: 1;
			transform: scale(1.1, 0.94);
		}
		42% {
			transform: scale(0.95, 1.07);
			filter: brightness(1.4);
		}
		62% {
			transform: scale(1.03, 0.98);
		}
		80% {
			transform: scale(0.99, 1.01);
			filter: brightness(1.05);
		}
		100% {
			transform: none;
			filter: brightness(1);
		}
	}

	/* burst: constant on-screen size, like the upgrade badge */
	.fx-burst {
		width: 0;
		height: 0;
		transform: scale(calc(1 / var(--zoom, 1)));
	}
	.fx-burst > span {
		position: absolute;
		left: 0;
		top: 0;
	}
	.fx-burst-upgrade {
		--burst: 0.6s;
	}
	.fx-burst-place {
		--burst: 0.36s;
	}
	.ring {
		width: 150px;
		height: 150px;
		border-radius: 999px;
		border: 5px solid var(--color-mustard);
		box-shadow: 0 0 18px rgb(242 181 68 / 0.7);
		animation: ring 0.7s cubic-bezier(0.2, 0.7, 0.3, 1) var(--burst) both;
	}
	@keyframes ring {
		0% {
			transform: translate(-50%, -50%) scale(0.1);
			opacity: 0.9;
			border-width: 14px;
		}
		100% {
			transform: translate(-50%, -50%) scale(1.25);
			opacity: 0;
			border-width: 1px;
		}
	}
	.spark {
		display: block;
		line-height: 0;
		animation: spark 0.9s cubic-bezier(0.15, 0.7, 0.35, 1) calc(var(--burst) + var(--sd)) both;
	}
	@keyframes spark {
		0% {
			transform: translate(-50%, -50%) rotate(var(--a)) translateX(0) rotate(calc(-1 * var(--a)))
				scale(0);
			opacity: 0;
		}
		20% {
			opacity: 1;
			transform: translate(-50%, -50%) rotate(var(--a)) translateX(calc(var(--r) * 0.5))
				rotate(calc(-1 * var(--a))) scale(1.15);
		}
		70% {
			opacity: 1;
		}
		100% {
			transform: translate(-50%, -50%) rotate(var(--a)) translateX(var(--r))
				rotate(calc(-1 * var(--a) + 90deg)) scale(0.35);
			opacity: 0;
		}
	}
	.puff {
		width: 22px;
		height: 22px;
		border-radius: 999px;
		background: var(--color-card);
		box-shadow: 0 2px 6px rgb(154 74 46 / 0.18);
		animation: puff 0.7s ease-out calc(var(--burst) + var(--j) * 50ms) both;
	}
	@keyframes puff {
		0% {
			transform: translate(-50%, -50%) scale(0.2);
			opacity: 0;
		}
		25% {
			opacity: 0.95;
		}
		100% {
			transform: translate(
					calc(-50% + var(--side) * (40px + var(--j) * 28px)),
					calc(-50% - 6px - var(--j) * 8px)
				)
				scale(calc(1.3 - var(--j) * 0.25));
			opacity: 0;
		}
	}
	.level {
		white-space: nowrap;
		border-radius: 999px;
		background: var(--color-sage);
		color: #fff;
		font-weight: 600;
		font-size: 17px;
		padding: 4px 14px 5px;
		box-shadow: 0 4px 0 0 #44725c;
		animation: level 1.9s cubic-bezier(0.34, 1.56, 0.64, 1) calc(var(--burst) + 0.15s) both;
	}
	@keyframes level {
		0% {
			transform: translate(-50%, -50%) scale(0.3);
			opacity: 0;
		}
		22% {
			transform: translate(-50%, -190%) scale(1.08);
			opacity: 1;
		}
		32% {
			transform: translate(-50%, -180%) scale(1);
		}
		78% {
			transform: translate(-50%, -200%) scale(1);
			opacity: 1;
		}
		100% {
			transform: translate(-50%, -240%) scale(0.9);
			opacity: 0;
		}
	}

	/* while the camera moves, badges step back (they'd jump to the target size otherwise) */
	:global([data-gliding]) .upgrade-badge {
		opacity: 0;
	}
	/* --- light switch --- */
	.light-switch {
		z-index: 2;
		transform-origin: 50% 50%;
	}
	.rocker-face {
		transition: fill 140ms ease-out;
	}
	.switch-glow {
		z-index: 99995;
		width: 0.3%;
		height: 0.29%;
		border-radius: 50%;
		transform: translate(-50%, -50%);
		background: #f2b544;
		box-shadow: 0 0 6px 2px rgb(242 181 68 / 0.7);
	}
	@media (prefers-reduced-motion: reduce) {
		.rocker-face {
			transition: none;
		}
		.fx,
		.fx-burst {
			display: none;
		}
	}
</style>

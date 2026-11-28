<script lang="ts">
	import {
		CANVAS,
		MASCOT_BOX,
		MASCOT_URL,
		MASCOT_Z,
		PLATTER,
		ROOM_BASE_URL,
		ROOM_BOX,
		boxStyle,
		type Box,
		type Layer,
		type RoomFx
	} from '#lib/cabin/canvas.js';
	import Glimmer from './Glimmer.svelte';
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
		fx = null
	}: {
		/** Item layers to draw (any order; sorted by z). */
		layers: Layer[];
		/** Fullscreen pinch/drag zoom; otherwise a static view of the whole room. */
		zoomable?: boolean;
		/** Item id that gets a warm glow (and the zoomable view glides to it). */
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
	} = $props();

	// --- placement / upgrade animation ---
	/** Wait for the camera to glide to the item (ZoomPan: 250 ms delay + 450 ms glide). */
	const FX_DELAY = 650;
	const fxLayer = $derived(fx ? (layers.find((l) => l.id === fx.id) ?? null) : null);
	const pct = (n: number) => `${(n / CANVAS) * 100}%`;
	/** Squash & stretch around the item's foot, not the canvas centre. */
	const footOf = (b: Box) => `${pct(b.x + b.w / 2)} ${pct(b.y + b.h)}`;
	/** Sparkles: all around for an upgrade, a fountain upwards when an item lands. */
	const sparks = $derived(
		Array.from({ length: 10 }, (_, i) => {
			const up = fx?.kind === 'place';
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

	/** Badge spot: the centre of the item, or below Mochi when Mochi stands on that spot. */
	function badgeAt(b: Box) {
		const x = b.x + b.w / 2;
		const y = b.y + b.h / 2;
		const m = MASCOT_BOX;
		const covered = x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h;
		const below = b.y + b.h - (m.y + m.h);
		return { x, y: covered && below > 0 ? m.y + m.h + below / 2 : y };
	}

	// --- tap → item: topmost layer whose box contains the point and whose pixel there is opaque ---
	const imgs: Record<string, HTMLImageElement> = $state({});
	let probe: CanvasRenderingContext2D | null = null;

	function opaqueAt(img: HTMLImageElement | undefined, x: number, y: number) {
		if (!img?.complete || !img.naturalWidth) return true; // can't tell: trust the box
		probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
		if (!probe) return true;
		const f = img.naturalWidth / CANVAS;
		probe.clearRect(0, 0, 1, 1);
		probe.drawImage(img, x * f, y * f, Math.max(1, 4 * f), Math.max(1, 4 * f), 0, 0, 1, 1);
		return probe.getImageData(0, 0, 1, 1).data[3] > 20;
	}

	function hit(x: number, y: number) {
		const inside = (b: Box) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
		const candidates = [...layers].sort((a, b) => b.z - a.z).filter((l) => inside(l.box));
		return candidates.find((l) => opaqueAt(imgs[l.id], x, y)) ?? null;
	}

	const stack = $derived(
		[
			...layers.map((l) => ({ ...l, mascot: false })),
			{
				id: '__mascot',
				url: MASCOT_URL,
				name: 'Mochi',
				z: MASCOT_Z,
				box: MASCOT_BOX,
				mascot: true,
				vinyl: null
			}
		].sort((a, b) => a.z - b.z)
	);
	const highlighted = $derived(layers.find((l) => l.id === highlight) ?? null);
	const label = $derived(
		layers.length ? `Your cabin with ${layers.map((l) => l.name).join(', ')}` : 'Your empty cabin'
	);
</script>

{#snippet scene()}
	<div class="absolute inset-0" role="img" aria-label={label}>
		<img src={ROOM_BASE_URL} alt="" class="absolute inset-0 h-full w-full" draggable="false" />
		{#each stack as layer (layer.id)}
			{@const fxHere = fx && layer.id === fx.id ? fx : null}
			<img
				bind:this={imgs[layer.id]}
				src={layer.url}
				alt=""
				draggable="false"
				class={[
					'pointer-events-none absolute inset-0 h-full w-full',
					layer.mascot && 'mascot',
					layer.id === highlight && 'glow',
					fxHere && `fx-${fxHere.kind}`,
					faded.includes(layer.id) && 'opacity-35'
				]}
				style:transform-origin={fxHere ? footOf(layer.box) : undefined}
				style:--fx-delay={fxHere ? `${FX_DELAY}ms` : undefined}
			/>
			{#if fxHere?.kind === 'upgrade'}
				<!-- the previous level's art charges up and bursts away on top of the new one -->
				<img
					src={fxHere.from}
					alt=""
					draggable="false"
					class="fx-old pointer-events-none absolute inset-0 h-full w-full"
					style:transform-origin={footOf(layer.box)}
					style:--fx-delay="{FX_DELAY}ms"
				/>
			{/if}
			{#if layer.vinyl}
				<!-- the vinyl lies on the record player's platter: a disc squashed into its ellipse -->
				<div
					class="pointer-events-none absolute"
					style:left="{((PLATTER.cx - PLATTER.rx) / CANVAS) * 100}%"
					style:top="{((PLATTER.cy - PLATTER.rx) / CANVAS) * 100}%"
					style:width="{((2 * PLATTER.rx) / CANVAS) * 100}%"
					style:height="{((2 * PLATTER.rx) / CANVAS) * 100}%"
					style:transform="scaleY({PLATTER.ry / PLATTER.rx})"
				>
					<Vinyl vinyl={layer.vinyl} spinning class="h-full w-full" />
				</div>
			{/if}
		{/each}
		{#if outline}
			<div
				class="pointer-events-none absolute animate-pulse rounded-[1%] border-clay"
				style="{boxStyle(outline, 12)};border-width:{CANVAS * 0.003}px;border-style:solid"
			></div>
		{/if}
	</div>
	{#if fx && fxLayer}
		{@const b = fxLayer.box}
		<div
			class={['fx-burst pointer-events-none absolute', `fx-burst-${fx.kind}`]}
			style:left={pct(b.x + b.w / 2)}
			style:top={pct(fx.kind === 'place' ? b.y + b.h * 0.8 : b.y + b.h / 2)}
			style:--fx-delay="{FX_DELAY}ms"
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
				style:left="{(badgeAt(l.box).x / CANVAS) * 100}%"
				style:top="{(badgeAt(l.box).y / CANVAS) * 100}%"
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
		initialZoom={1.4}
		focus={highlighted?.box}
		ontap={onselect ? (x: number, y: number) => onselect(hit(x, y)?.id ?? null) : undefined}
	>
		{@render scene()}
	</ZoomPan>
{:else}
	<!-- static: crop the square canvas to the room area -->
	<div class="relative w-full overflow-hidden" style:aspect-ratio="{ROOM_BOX.w} / {ROOM_BOX.h}">
		<div
			class="absolute"
			style:width="{(CANVAS / ROOM_BOX.w) * 100}%"
			style:left="{(-ROOM_BOX.x / ROOM_BOX.w) * 100}%"
			style:top="{(-ROOM_BOX.y / ROOM_BOX.h) * 100}%"
			style:aspect-ratio="1"
		>
			{@render scene()}
		</div>
	</div>
{/if}

<style>
	.mascot {
		animation: bob 3.2s ease-in-out infinite;
		transform-origin: 50% 60%;
	}
	@keyframes bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-0.3%);
		}
	}
	.glow {
		animation: glow 1.1s ease-in-out 4;
	}
	@keyframes glow {
		0%,
		100% {
			filter: drop-shadow(0 0 0 rgb(242 181 68 / 0));
		}
		50% {
			filter: drop-shadow(0 0 14px rgb(242 181 68 / 0.95)) brightness(1.08);
		}
	}
	/* the badge keeps a constant on-screen size at any zoom */
	.upgrade-badge {
		display: block;
		padding: 4px;
		/* centred on the item, so it's clear which item it belongs to in a crowded room */
		transform: translate(-50%, -50%) scale(calc(1 / var(--zoom, 1)));
		transform-origin: 50% 50%;
		-webkit-tap-highlight-color: transparent;
	}

	/* --- placement: the item drops in, lands with a squash, a puff of dust and sparkles --- */
	.fx-place {
		animation:
			land 0.85s cubic-bezier(0.3, 0, 0.4, 1) var(--fx-delay) both,
			glow 1.1s ease-in-out calc(var(--fx-delay) + 0.7s) 3;
	}
	@keyframes land {
		0% {
			opacity: 0;
			transform: translateY(-7%) scale(0.92, 1.06);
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
	.fx-old {
		animation: charge 0.75s ease-in var(--fx-delay) both;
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
	.fx-upgrade {
		animation:
			reveal 0.95s cubic-bezier(0.3, 0, 0.3, 1) calc(var(--fx-delay) + 0.6s) both,
			glow 1.1s ease-in-out calc(var(--fx-delay) + 1.4s) 3;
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
		--burst: calc(var(--fx-delay) + 0.6s);
	}
	.fx-burst-place {
		--burst: calc(var(--fx-delay) + 0.36s);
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

	@media (prefers-reduced-motion: reduce) {
		.mascot,
		.glow,
		.fx-place,
		.fx-upgrade {
			animation: none;
		}
		.fx-old,
		.fx-burst {
			display: none;
		}
	}
</style>

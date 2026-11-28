<script lang="ts">
	import {
		CANVAS,
		MASCOT_BOX,
		MASCOT_URL,
		MASCOT_Z,
		ROOM_BASE_URL,
		ROOM_BOX,
		boxStyle,
		type Box,
		type Layer
	} from '#lib/cabin/canvas.js';
	import UpgradeBadge from './UpgradeBadge.svelte';
	import ZoomPan from './ZoomPan.svelte';

	let {
		layers,
		zoomable = false,
		highlight,
		outline,
		faded = [],
		onselect,
		selected = null,
		budget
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
	} = $props();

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
			{ id: '__mascot', url: MASCOT_URL, name: 'Mochi', z: MASCOT_Z, box: MASCOT_BOX, mascot: true }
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
			<img
				bind:this={imgs[layer.id]}
				src={layer.url}
				alt=""
				draggable="false"
				class={[
					'pointer-events-none absolute inset-0 h-full w-full',
					layer.mascot && 'mascot',
					layer.id === highlight && 'glow',
					faded.includes(layer.id) && 'opacity-35'
				]}
			/>
		{/each}
		{#if outline}
			<div
				class="pointer-events-none absolute animate-pulse rounded-[1%] border-clay"
				style="{boxStyle(outline, 12)};border-width:{CANVAS * 0.003}px;border-style:solid"
			></div>
		{/if}
	</div>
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
	@media (prefers-reduced-motion: reduce) {
		.mascot,
		.glow {
			animation: none;
		}
	}
</style>

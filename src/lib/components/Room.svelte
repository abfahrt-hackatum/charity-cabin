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
	import ZoomPan from './ZoomPan.svelte';

	let {
		layers,
		zoomable = false,
		highlight,
		outline,
		faded = []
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
	} = $props();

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
	<div class="relative h-full w-full" role="img" aria-label={label}>
		<img src={ROOM_BASE_URL} alt="" class="absolute inset-0 h-full w-full" draggable="false" />
		{#each stack as layer (layer.id)}
			<img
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
{/snippet}

{#if zoomable}
	<ZoomPan room={ROOM_BOX} initialZoom={1.4} focus={highlighted?.box}>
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
	@media (prefers-reduced-motion: reduce) {
		.mascot,
		.glow {
			animation: none;
		}
	}
</style>

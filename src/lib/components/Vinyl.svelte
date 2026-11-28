<script lang="ts">
	import type { VinylArt } from '#lib/cabin/canvas.js';

	/**
	 * A branded record: cocoa disc with grooves, the NGO's colour on the label and its logo in the
	 * middle. Without a vinyl it draws an empty spot (dashed caramel outline). Spins when asked
	 * (off with prefers-reduced-motion).
	 */
	let {
		vinyl,
		spinning = false,
		class: klass = ''
	}: { vinyl: VinylArt | null; spinning?: boolean; class?: string } = $props();

	const uid = $props.id();
	const initials = $derived.by(() => {
		if (!vinyl) return '';
		const words = vinyl.ngoName.replace(/^the\s+/i, '').split(/\s+/);
		return (words.length > 1 ? words[0][0] + words[1][0] : vinyl.ngoName.slice(0, 2)).toUpperCase();
	});
</script>

<svg
	viewBox="-50 -50 100 100"
	class={['block aspect-square', klass]}
	role="img"
	aria-label={vinyl ? `${vinyl.title} vinyl by ${vinyl.ngoName}` : 'No vinyl'}
>
	{#if vinyl}
		<defs>
			<clipPath id="{uid}-label"><circle r="13" /></clipPath>
		</defs>
		<g class={spinning ? 'spin' : undefined}>
			<circle r="48" fill="#4A2F22" />
			{#each [43, 38.5, 34, 29.5, 25] as r (r)}
				<circle {r} fill="none" stroke="#FFF7EC" stroke-opacity="0.09" stroke-width="0.8" />
			{/each}
			<!-- soft sheen, turns with the disc so the spin is visible -->
			<path
				d="M -32 -30 A 44 44 0 0 1 10 -43"
				fill="none"
				stroke="#FFF7EC"
				stroke-opacity="0.22"
				stroke-width="3"
				stroke-linecap="round"
			/>
			<circle r="20" fill={vinyl.color} />
			<circle r="14.5" fill="#FFFDF8" />
			{#if vinyl.logoUrl}
				<image
					href={vinyl.logoUrl}
					x="-10.5"
					y="-10.5"
					width="21"
					height="21"
					preserveAspectRatio="xMidYMid meet"
					clip-path="url(#{uid}-label)"
				/>
			{:else}
				<text
					text-anchor="middle"
					dominant-baseline="central"
					font-family="Fredoka, ui-rounded, sans-serif"
					font-weight="600"
					font-size="10"
					fill={vinyl.color}
				>
					{initials}
				</text>
			{/if}
			<circle r="1.6" fill="#C9A27C" />
		</g>
	{:else}
		<circle
			r="46"
			fill="#FFFFFF"
			fill-opacity="0.5"
			stroke="#C9A27C"
			stroke-width="2"
			stroke-dasharray="6 5"
		/>
		<circle r="2.5" fill="#C9A27C" />
	{/if}
</svg>

<style>
	.spin {
		animation: spin 4s linear infinite;
		transform-origin: 0 0;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.spin {
			animation: none;
		}
	}
</style>

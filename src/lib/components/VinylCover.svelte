<script lang="ts">
	import type { VinylArt } from '#lib/cabin/canvas.js';
	import NgoLogo from './NgoLogo.svelte';
	import Vinyl from './Vinyl.svelte';

	/** Record sleeve in the NGO's colour with the disc peeking out (store and collection tiles). */
	let { vinyl, class: klass = '' }: { vinyl: VinylArt; class?: string } = $props();
</script>

<div
	class={['relative overflow-hidden rounded-xl bg-tile', klass]}
	role="img"
	aria-label="{vinyl.title} vinyl by {vinyl.ngoName}"
>
	<div class="absolute inset-y-[14%] right-[3%] aspect-square" aria-hidden="true">
		<Vinyl {vinyl} class="h-full w-full" />
	</div>
	<div
		class="absolute inset-y-[18%] left-[5%] grid aspect-square place-items-center rounded-card shadow-warm"
		style:background={vinyl.color}
		aria-hidden="true"
	>
		<NgoLogo name={vinyl.ngoName} logoUrl={vinyl.logoUrl} color={vinyl.color} size={56} />
	</div>
</div>

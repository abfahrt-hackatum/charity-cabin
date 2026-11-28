<script lang="ts">
	import { encode } from 'uqr';

	let {
		url,
		size = 300,
		label
	}: {
		url: string;
		/** Rendered width and height in px (the stage is 1920 × 1080). */
		size?: number;
		/** Accessible name. */
		label: string;
	} = $props();

	/** High error correction leaves room for the logo in the middle. */
	const qr = $derived(encode(url, { ecc: 'H', border: 0 }));
	const n = $derived(qr.size);
	/** Logo tile in modules, odd so it sits exactly on the centre; about 7% of the area. */
	const hole = $derived(Math.round(n * 0.27) | 1);
	const lo = $derived((n - hole) / 2);
	const inFinder = (x: number, y: number) =>
		(x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
	const inHole = (x: number, y: number) =>
		x >= lo - 0.5 && x < lo + hole + 0.5 && y >= lo - 0.5 && y < lo + hole + 0.5;

	/** Data modules as one path of round dots. */
	const dots = $derived.by(() => {
		let d = '';
		for (let y = 0; y < n; y++)
			for (let x = 0; x < n; x++)
				if (qr.data[y][x] && !inFinder(x, y) && !inHole(x, y))
					d += `M${x + 0.5} ${y + 0.07}a.43 .43 0 1 0 .001 0Z`;
		return d;
	});
	const finders = $derived([
		[0, 0],
		[n - 7, 0],
		[0, n - 7]
	]);
</script>

<svg viewBox="-0.5 -0.5 {n + 1} {n + 1}" width={size} height={size} role="img" aria-label={label}>
	<path d={dots} fill="var(--color-cocoa)" />
	{#each finders as [fx, fy] (`${fx},${fy}`)}
		<rect
			x={fx + 0.5}
			y={fy + 0.5}
			width="6"
			height="6"
			rx="0"
			fill="none"
			stroke="var(--color-cocoa)"
			stroke-width="1"
		/>
		<!-- square and cocoa: scanners look for sharp dark finder squares (rounded or clay ones failed
		     to decode in testing) -->
		<rect x={fx + 2} y={fy + 2} width="3" height="3" fill="var(--color-cocoa)" />
	{/each}
	<rect x={lo} y={lo} width={hole} height={hole} rx={hole * 0.28} fill="var(--color-peach)" />
	<image
		href="/cabin/logo.svg"
		x={lo + hole * 0.14}
		y={lo + hole * 0.12}
		width={hole * 0.72}
		height={hole * 0.72}
	/>
</svg>

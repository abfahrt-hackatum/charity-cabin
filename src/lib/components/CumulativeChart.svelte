<script lang="ts">
	type Series = { id: string; name: string; color: string; values: number[] };

	let {
		series,
		labels,
		total,
		format,
		label
	}: {
		/** One line per entity; every `values` array has one entry per label. */
		series: Series[];
		/** X axis labels, one per point. */
		labels: string[];
		/** Optional sum line, drawn dashed in the text colour on top of the series. */
		total?: { name: string; values: number[] };
		format: (v: number) => string;
		/** Accessible name of the chart. */
		label: string;
	} = $props();

	const HEIGHT = 150;
	const PAD = { top: 10, right: 8, bottom: 22, left: 40 };

	let width = $state(320);
	let hovered = $state<number | null>(null);

	const n = $derived(labels.length);
	const max = $derived(
		niceMax(
			Math.max(
				1,
				...series.flatMap((s) => s.values),
				...(total && series.length > 1 ? total.values : [])
			)
		)
	);
	const x = (i: number) => PAD.left + (n <= 1 ? 0 : (i / (n - 1)) * (width - PAD.left - PAD.right));
	const y = (v: number) => PAD.top + (1 - v / max) * (HEIGHT - PAD.top - PAD.bottom);
	/** The sum line only adds information when there are at least two series. */
	const sum = $derived(total && series.length > 1 ? total : undefined);
	const lines = $derived([...series.map((s) => s.values), ...(sum ? [sum.values] : [])]);
	const STROKE = 2.5;
	/**
	 * Pixel y of every line at every point. NGO lines that would cover each other (e.g. an even
	 * split between two NGOs) are fanned out side by side, one stroke apart, so each stays visible.
	 * The total line (dashed, drawn on top) always sits at its true value, and where every line is
	 * at 0 € (the start) they all meet in one point. The tooltip still shows the exact values.
	 */
	const ys = $derived.by(() => {
		const out = lines.map((values) => values.map(y));
		for (let i = 0; i < n; i++) {
			if (lines.every((values) => values[i] === 0)) continue;
			const order = series.map((_, l) => l).sort((a, b) => out[a][i] - out[b][i] || a - b);
			for (let k = 0; k < order.length;) {
				let end = k + 1;
				while (end < order.length && out[order[end]][i] - out[order[end - 1]][i] < STROKE) end++;
				const group = order.slice(k, end);
				const mid = group.reduce((acc, l) => acc + out[l][i], 0) / group.length;
				group.forEach((l, j) => (out[l][i] = mid + (j - (group.length - 1) / 2) * STROKE));
				k = end;
			}
		}
		return out;
	});
	const path = (l: number) =>
		ys[l].map((py, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${py.toFixed(1)}`).join('');
	const dotAt = $derived(hovered ?? n - 1);
	const ticks = $derived([0, max / 2, max]);
	/** Show at most ~5 x labels, always the first and the last. */
	const labelStep = $derived(Math.max(1, Math.ceil((n - 1) / 4)));
	const showLabel = (i: number) =>
		i === 0 || i === n - 1 || (i % labelStep === 0 && n - 1 - i >= labelStep / 2);

	function niceMax(v: number) {
		const mag = 10 ** Math.floor(Math.log10(v));
		const step = [1, 2, 2.5, 5, 10].find((s) => s * mag >= v)!;
		return step * mag;
	}

	function onMove(e: PointerEvent) {
		const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
		const px = e.clientX - rect.left;
		const span = width - PAD.left - PAD.right;
		hovered = Math.max(0, Math.min(n - 1, Math.round(((px - PAD.left) / span) * (n - 1))));
	}
	const tooltip = $derived(
		hovered === null
			? null
			: {
					label: labels[hovered],
					rows: series
						.map((s) => ({ ...s, value: s.values[hovered!] }))
						.sort((a, b) => b.value - a.value),
					total: sum?.values[hovered]
				}
	);
</script>

<div class="relative" bind:clientWidth={width}>
	<svg
		viewBox="0 0 {width} {HEIGHT}"
		width="100%"
		height={HEIGHT}
		role="img"
		aria-label={label}
		class="touch-pan-y overflow-visible"
		onpointermove={onMove}
		onpointerdown={onMove}
		onpointerleave={() => (hovered = null)}
	>
		<!-- recessive grid + y labels -->
		{#each ticks as t (t)}
			<line
				x1={PAD.left}
				x2={width - PAD.right}
				y1={y(t)}
				y2={y(t)}
				stroke="var(--color-line)"
				stroke-width="1"
				stroke-dasharray={t ? '3 4' : undefined}
			/>
			<text
				x={PAD.left - 6}
				y={y(t)}
				dy="0.32em"
				text-anchor="end"
				class="fill-mocha text-[10px] font-bold"
			>
				{format(t)}
			</text>
		{/each}
		{#each labels as l, i (i)}
			{#if showLabel(i)}
				<text
					x={x(i)}
					y={HEIGHT - 6}
					text-anchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
					class="fill-mocha text-[10px] font-bold"
				>
					{l}
				</text>
			{/if}
		{/each}

		{#if hovered !== null}
			<line
				x1={x(hovered)}
				x2={x(hovered)}
				y1={PAD.top}
				y2={HEIGHT - PAD.bottom}
				stroke="var(--color-mocha)"
				stroke-width="1"
			/>
		{/if}

		{#each series as s, l (s.id)}
			<path
				d={path(l)}
				fill="none"
				stroke={s.color}
				stroke-width="2.5"
				stroke-linejoin="round"
				stroke-linecap="round"
			/>
			<!-- end dot (or the hovered point) with a surface ring -->
			<circle
				cx={x(dotAt)}
				cy={ys[l][dotAt]}
				r="4.5"
				fill={s.color}
				stroke="var(--color-card)"
				stroke-width="2"
			/>
		{/each}
		{#if sum}
			<path
				d={path(series.length)}
				fill="none"
				stroke="var(--color-cocoa)"
				stroke-width="2"
				stroke-dasharray="5 4"
				stroke-linejoin="round"
			/>
			<circle
				cx={x(dotAt)}
				cy={ys[series.length][dotAt]}
				r="4.5"
				fill="var(--color-cocoa)"
				stroke="var(--color-card)"
				stroke-width="2"
			/>
		{/if}
	</svg>

	{#if tooltip}
		<div
			class="pointer-events-none absolute -top-2 z-10 w-max rounded-xl bg-cocoa px-3 py-2 text-xs text-cream shadow-warm"
			style:left="{Math.min(Math.max(x(hovered!), 70), width - 70)}px"
			style:transform="translate(-50%, -100%)"
			role="status"
		>
			<p class="font-bold">{tooltip.label}</p>
			{#if sum && tooltip.total !== undefined}
				<p class="font-bold tabular-nums">{sum.name}: {format(tooltip.total)}</p>
			{/if}
			{#each tooltip.rows as r (r.id)}
				<p class="flex items-center gap-1.5 tabular-nums">
					<span class="h-2 w-2 rounded-full" style:background={r.color}></span>
					{r.name}: {format(r.value)}
				</p>
			{/each}
		</div>
	{/if}

	<!-- legend with current totals (identity never by color alone): the total on its own row,
	     then two even columns, so no entry is left alone on a line -->
	<ul class="mt-2 grid grid-cols-[auto_auto] justify-start gap-x-5 gap-y-1 text-xs">
		{#if sum}
			<li class="col-span-2 flex items-center gap-1.5">
				<svg width="14" height="4" aria-hidden="true">
					<line
						x1="0"
						x2="14"
						y1="2"
						y2="2"
						stroke="var(--color-cocoa)"
						stroke-width="2"
						stroke-dasharray="4 2"
					/>
				</svg>
				<span class="font-bold">{sum.name}</span>
				<span class="text-mocha tabular-nums">{format(sum.values[n - 1] ?? 0)}</span>
			</li>
		{/if}
		{#each series as s (s.id)}
			<li class="flex items-center gap-1.5 whitespace-nowrap">
				<span class="h-2.5 w-2.5 shrink-0 rounded-full" style:background={s.color}></span>
				<span class="font-bold">{s.name}</span>
				<span class="text-mocha tabular-nums">{format(s.values[n - 1] ?? 0)}</span>
			</li>
		{/each}
	</ul>

	<!-- table view for screen readers -->
	<!-- wrapped: tables ignore the clipping of sr-only, so the caption leaked into the layout -->
	<div class="sr-only">
		<table>
			<caption>{label}</caption>
			<thead>
				<tr>
					<th>Month</th>{#each series as s (s.id)}<th>{s.name}</th>{/each}{#if sum}<th>
							{sum.name}
						</th>{/if}
				</tr>
			</thead>
			<tbody>
				{#each labels as l, i (i)}
					<tr>
						<td>{l}</td>{#each series as s (s.id)}<td>
								{format(s.values[i])}
							</td>{/each}{#if sum}<td>
								{format(sum.values[i])}
							</td>{/if}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

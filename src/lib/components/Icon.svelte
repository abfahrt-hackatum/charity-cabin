<script lang="ts" module>
	// Simple line icons with rounded stroke ends (24×24 grid).
	const PATHS = {
		home: 'M4 11.5 12 5l8 6.5M6.5 9.5V19h11V9.5M10 19v-5h4v5',
		bag: 'M5.5 8h13l-1 11h-11l-1-11ZM9 8V7a3 3 0 0 1 6 0v1',
		heart: 'M12 19s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 7a3.8 3.8 0 0 1 7 2.5C19 14.6 12 19 12 19Z',
		leaf: 'M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 7-7',
		book: 'M5 5.5A1.5 1.5 0 0 1 6.5 4H19v13H6.5A1.5 1.5 0 0 0 5 18.5v-13ZM5 18.5A1.5 1.5 0 0 0 6.5 20H19',
		hands: 'M4 13l4-4 3 1 3-3h3l3 3M4 13l5 5h4l5-5M11 10l-2 3',
		paw: 'M8.5 10a1.5 2 0 1 0 0-.01M15.5 10a1.5 2 0 1 0 0-.01M5.5 13.5a1.3 1.7 0 1 0 0-.01M18.5 13.5a1.3 1.7 0 1 0 0-.01M12 13c-3 0-4.5 3-4.5 4.5S9 19.5 12 19.5s4.5-.5 4.5-2S15 13 12 13Z',
		plus: 'M12 6v12M6 12h12',
		check: 'M6 12.5 10 16.5 18 8',
		lock: 'M7 11h10v8H7v-8ZM9 11V8.5a3 3 0 0 1 6 0V11',
		back: 'M14.5 6 8.5 12l6 6',
		next: 'M9.5 6l6 6-6 6',
		pin: 'M12 20s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10Zm0-8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
		settings: 'M4 7h9M17 7h3M15 5v4M4 12h3M11 12h9M9 10v4M4 17h11M19 17h1M17 15v4',
		logout: 'M14 5H7v14h7M11 12h9M17 9l3 3-3 3',
		gift: 'M5 10h14v9H5v-9ZM4 7h16v3H4V7ZM12 7v12M12 7c-1.5-3-5-3-4.5-1S12 7 12 7Zm0 0c1.5-3 5-3 4.5-1S12 7 12 7Z',
		clock: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-12v4l3 2',
		edit: 'M5 19h3.5L18 9.5 14.5 6 5 15.5V19ZM13 7.5 16.5 11',
		trash: 'M5 7h14M9.5 7V5h5v2M7 7l1 12h8l1-12',
		image: 'M5 5h14v14H5V5Zm0 10 4-4 4 4 2-2 4 4M14.5 9.5h0',
		news: 'M5 6h11v13H6.5A1.5 1.5 0 0 1 5 17.5V6Zm11 4h3v7.5a1.5 1.5 0 0 1-3 0M8 9.5h5M8 13h5M8 16h3',
		users:
			'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 8c0-3 2.2-5 5-5s5 2 5 5M16 5.5a3 3 0 0 1 0 5.5M17.5 14c1.5.6 2.5 2.4 2.5 5',
		sparkle: 'M12 4c.6 4 2 5.4 6 6-4 .6-5.4 2-6 6-.6-4-2-5.4-6-6 4-.6 5.4-2 6-6Z',
		forward: 'M5 7v10l7-5-7-5Zm7 0v10l7-5-7-5Z',
		calendar: 'M5 6h14v13H5V6Zm0 4h14M9 4v4M15 4v4',
		external: 'M13 5h6v6M19 5l-8 8M17 14v5H5V7h5',
		sun: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6',
		cap: 'M3 9.5 12 5l9 4.5-9 4.5-9-4.5ZM7 11.5V16c1.5 1.3 3 2 5 2s3.5-.7 5-2v-4.5M21 9.5v4.5',
		utensils: 'M7 4v5.5a2 2 0 0 0 4 0V4M9 4v16M16.5 20V4c-2 1-3 3.5-3 6.5 0 1.5.7 2.5 3 2.5',
		waves:
			'M4 9c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 2.5 1.3 2.5 1.3M4 15c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 2.5 1.3 2.5 1.3',
		shelter: 'M4 11.5 12 5l8 6.5M6.5 9.5V19h11V9.5M12 11.5v5M9.5 14h5'
	} as const;
	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let {
		name,
		size = 20,
		stroke = 2,
		class: klass = ''
	}: { name: IconName; size?: number; stroke?: number; class?: string } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={stroke}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
	class={klass}
>
	<path d={PATHS[name]} />
</svg>

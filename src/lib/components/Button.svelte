<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
	type Props = {
		variant?: Variant;
		size?: 'md' | 'sm';
		block?: boolean;
		children: Snippet;
		href?: string;
	} & HTMLButtonAttributes &
		HTMLAnchorAttributes;

	let {
		variant = 'primary',
		size = 'md',
		block = false,
		href,
		children,
		class: klass = '',
		...rest
	}: Props = $props();

	const variants: Record<Variant, string> = {
		primary:
			'bg-clay text-white shadow-[0_5px_0_0_var(--color-clay-dark)] active:translate-y-[5px] active:shadow-none',
		secondary:
			'bg-card text-cocoa border-2 border-line shadow-[0_4px_0_0_var(--color-line)] active:translate-y-[4px] active:shadow-none',
		ghost: 'text-mocha hover:text-cocoa',
		danger:
			'bg-card text-clay border-2 border-clay/30 shadow-[0_4px_0_0_rgb(199_96_63/0.25)] active:translate-y-[4px] active:shadow-none'
	};
	const cls = $derived([
		'inline-flex items-center justify-center gap-2 rounded-full font-heading font-semibold transition-[transform,box-shadow] duration-75 select-none disabled:opacity-50 disabled:pointer-events-none',
		size === 'md' ? 'px-6 py-3.5 text-lg' : 'px-4 py-2 text-sm',
		block ? 'w-full' : '',
		variants[variant],
		klass
	]);
</script>

{#if href}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass resolved hrefs -->
	<a {href} class={cls} {...rest as HTMLAnchorAttributes}>{@render children()}</a>
{:else}
	<button class={cls} {...rest as HTMLButtonAttributes}>{@render children()}</button>
{/if}

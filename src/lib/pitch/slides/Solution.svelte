<script lang="ts">
	import Glimmer from '#lib/components/Glimmer.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { IconName } from '#lib/components/icons.js';
	import NgoLogo from '#lib/components/NgoLogo.svelte';
	import { rise } from '../motion';

	let {
		ngos,
		causeCount
	}: {
		ngos: { id: string; name: string; logoUrl: string | null; color: string }[];
		causeCount: number;
	} = $props();

	const CARDS: { icon: IconName | 'glimmer'; color: string; title: string; text: string }[] = [
		{
			icon: 'calendar',
			color: 'var(--color-sage)',
			title: 'Give monthly',
			text: 'Pick causes and real NGOs, split one monthly donation.'
		},
		{
			icon: 'glimmer',
			color: 'var(--color-mustard)',
			title: 'Earn Glimmers',
			text: '1 € = 1 Glimmer, dripping in every day.'
		},
		{
			icon: 'home',
			color: 'var(--color-terracotta)',
			title: 'Build your cabin',
			text: 'Furniture, upgrades and NGO exclusives for loyal givers.'
		},
		{
			icon: 'heart',
			color: 'var(--color-periwinkle)',
			title: 'See your impact',
			text: 'Your total per NGO, months given, news from the field.'
		}
	];
	const logos = $derived(ngos.filter((n) => n.logoUrl).slice(0, 12));
</script>

<div class="absolute top-[100px] left-[140px] w-[1640px]">
	<p class="kicker" in:rise>Our solution</p>
	<h2 class="mt-6 text-[88px] leading-[1.05]" in:rise={{ delay: 80 }}>Make monthly giving fun.</h2>
	<p class="mt-5 text-[42px] font-bold text-mocha" in:rise={{ delay: 160 }}>
		A cozy game that rewards staying, and shows what your money does.
	</p>
</div>

<div class="absolute top-[410px] left-[140px] grid w-[1640px] grid-cols-4 gap-8">
	{#each CARDS as card, i (card.title)}
		<div class="solution-card" in:rise={{ delay: 320 + i * 140 }}>
			<span
				class="icon"
				style:background="color-mix(in srgb, {card.color} 22%, white)"
				style:color={card.color}
			>
				{#if card.icon === 'glimmer'}
					<Glimmer size={68} animated />
				{:else}
					<Icon name={card.icon} size={56} stroke={2.2} />
				{/if}
			</span>
			<h3 class="mt-7 text-[40px] leading-tight">{card.title}</h3>
			<p class="mt-3 text-[30px] leading-snug font-bold text-mocha">{card.text}</p>
		</div>
	{/each}
</div>

<div
	class="absolute bottom-[100px] left-[140px] flex w-[1640px] items-center gap-6"
	in:rise={{ delay: 950 }}
>
	<p class="mr-4 shrink-0 text-[30px] font-bold text-mocha">
		<span class="font-heading text-[40px] font-semibold text-cocoa">{ngos.length}</span> real NGOs
		in
		<span class="font-heading text-[40px] font-semibold text-cocoa">{causeCount}</span> causes
	</p>
	{#each logos as ngo (ngo.id)}
		<NgoLogo name={ngo.name} logoUrl={ngo.logoUrl} color={ngo.color} size={72} />
	{/each}
</div>

<style>
	.solution-card {
		min-height: 380px;
		padding: 40px 32px;
		background: var(--color-card);
		border: 3px solid var(--color-line);
		border-radius: 32px;
		box-shadow: var(--shadow-warm);
	}
	.icon {
		display: grid;
		place-items: center;
		width: 104px;
		height: 104px;
		border-radius: 50%;
	}
</style>

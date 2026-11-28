<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { prefersReducedMotion } from 'svelte/motion';
	import { MediaQuery } from 'svelte/reactivity';
	import { BUILD_DAYS, glimmers } from '#lib/domain.js';
	import Button from '#lib/components/Button.svelte';
	import InfoLine from '#lib/components/InfoLine.svelte';
	import ItemSheet from '#lib/components/ItemSheet.svelte';
	import NgoExclusive from '#lib/components/NgoExclusive.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import Glimmer from '#lib/components/Glimmer.svelte';
	import GlimmerPill from '#lib/components/GlimmerPill.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import Room from '#lib/components/Room.svelte';
	import { RECORD_PLAYER_ID, type RoomFx } from '#lib/cabin/canvas.js';
	import Vinyl from '#lib/components/Vinyl.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let busy = $state(false);
	let toast = $state<string | null>(null);
	let highlight = $state<string | null>(null);
	let selectedId = $state<string | null>(null);
	let upgrading = $state(false);
	let upgradeError = $state<string | null>(null);
	/** Placement / upgrade animation in the room. */
	let fx = $state<RoomFx | null>(null);
	const selected = $derived(data.layers.find((l) => l.id === selectedId) ?? null);
	// uncollected glimmers count too: upgrading collects them first
	const balance = $derived(data.wallet.spendable);

	function select(id: string | null) {
		selectedId = id;
		upgradeError = null;
		if (id) toast = null;
	}

	/** Tap on an item or its upgrade badge: opens its sheet, or closes it if it's already open. */
	function toggle(id: string | null) {
		select(id && id === selectedId ? null : id);
	}

	/** Restart the glow even when the same item is highlighted again. */
	async function glow(id: string) {
		highlight = null;
		await tick();
		highlight = id;
	}
	/** Restart the room animation even for the same item. */
	async function play(next: RoomFx) {
		fx = null;
		await tick();
		fx = next;
	}
	let toastTimer: ReturnType<typeof setTimeout> | undefined;

	// Collected glimmers fly from the Collect button into the balance pill.
	const FLIGHT_MS = 850;
	let pill = $state<HTMLElement>();
	let collectButton = $state<HTMLElement>();
	let from: DOMRect | undefined;
	let flying = $state<
		{ id: number; x: number; y: number; dx: number; dy: number; delay: number }[]
	>([]);

	function burst(n: number) {
		if (!from || !pill || prefersReducedMotion.current) return;
		const to = pill.getBoundingClientRect();
		const tx = to.left + 27;
		const ty = to.top + to.height / 2;
		const x = from.left + from.width / 2;
		const y = from.top + from.height / 2;
		flying = Array.from({ length: Math.min(n, 8) }, (_, i) => {
			const sx = x + (Math.random() - 0.5) * from!.width * 0.8;
			const sy = y + (Math.random() - 0.5) * 16;
			return { id: Date.now() + i, x: sx, y: sy, dx: tx - sx, dy: ty - sy, delay: i * 70 };
		});
		setTimeout(() => (flying = []), FLIGHT_MS + 8 * 70 + 100);
	}

	function showToast(message: string, ms = 3500) {
		toast = message;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = null), ms);
	}

	onMount(() => {
		const params = page.url.searchParams;
		const placed = params.get('placed');
		const item = placed ? data.layers.find((l) => l.id === placed) : undefined;
		const player = params.has('vinyl')
			? data.layers.find((l) => l.id === RECORD_PLAYER_ID && l.vinyl)
			: undefined;
		if (player?.vinyl) {
			highlight = player.id;
			showToast(`${player.vinyl.title} is now spinning on your record player`, 4000);
		} else if (item) {
			highlight = item.id;
			void play({ id: item.id, kind: 'place' });
			showToast(`${item.name} is now in your cabin`, 4000);
		} else if (params.has('welcome')) {
			showToast(
				data.user.signupBonus > 0
					? `Welcome! Mochi just moved in and brought you a gift of ${glimmers(data.user.signupBonus)}. Collect it below.`
					: 'Welcome! Mochi just moved in. Collect your first glimmers below.',
				6000
			);
		}
		if (placed || params.has('welcome') || params.has('vinyl'))
			void goto(resolve('/(app)/room'), { state: page.state, shallow: true, replace: true });
		return () => clearTimeout(toastTimer);
	});

	/** Wide screens show the whole room (the mobile view starts zoomed in). */
	const wide = new MediaQuery('min-width: 768px');

	/**
	 * Night: the light switch on the wall turns the room lights off, leaving the fireplace and
	 * lamps (remembered per browser).
	 */
	const NIGHT_KEY = 'cabin-night';
	let night = $state(false);
	onMount(() => {
		try {
			night = localStorage.getItem(NIGHT_KEY) === '1';
		} catch {
			// storage blocked: start in day mode
		}
	});
	// the whole page goes dark with the room (also beside the mobile column)
	$effect(() => {
		document.documentElement.classList.toggle('night', night);
		return () => document.documentElement.classList.remove('night');
	});
	function toggleNight() {
		night = !night;
		try {
			localStorage.setItem(NIGHT_KEY, night ? '1' : '0');
		} catch {
			// not remembered, still switched
		}
	}

	const actions: { href: string; label: string; icon: IconName }[] = [
		{ href: resolve('/(app)/shop'), label: 'Shop', icon: 'bag' },
		{ href: resolve('/(app)/impact'), label: 'Impact', icon: 'heart' },
		{ href: resolve('/(app)/settings'), label: 'Settings', icon: 'settings' }
	];
</script>

<svelte:head><title>Your cabin · Charity Cabin</title></svelte:head>

<!-- on wide screens the room leaves the mobile column and fills the window -->
<main
	class={[
		'relative h-dvh overflow-hidden transition-colors duration-700 motion-reduce:transition-none md:fixed md:inset-0',
		night && 'bg-night'
	]}
>
	<Room
		layers={data.layers}
		zoomable
		initialZoom={wide.current ? 1 : 1.4}
		{highlight}
		onselect={toggle}
		selected={selectedId}
		budget={balance}
		{fx}
		{night}
		onlightswitch={toggleNight}
	/>

	<header
		class="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]"
	>
		<div class="flex items-center gap-2 rounded-full bg-cream/85 py-1.5 pr-4 pl-2 backdrop-blur">
			<img src="/cabin/logo.svg" alt="" class="h-7 w-7" />
			<h1 class="text-xl">Charity Cabin</h1>
		</div>
		<div class="pointer-events-auto">
			<GlimmerPill amount={data.wallet.balance} animated delay={FLIGHT_MS - 150} bind:ref={pill} />
		</div>
	</header>

	{#if !selected}
		<nav
			class="absolute right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-2 md:top-1/2 md:right-6 md:bottom-auto md:-translate-y-1/2"
			aria-label="Main"
		>
			{#each actions as a (a.href)}
				<!-- only unlocked NGO exclusives get a badge; news waits on the impact page -->
				{@const badge = a.label === 'Shop' ? data.unlocked : 0}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
				<a
					href={a.href}
					class="group"
					aria-label={badge ? `${a.label} (${badge} unlocked)` : a.label}
				>
					<span
						class="relative grid h-14 w-14 place-items-center rounded-full border-2 border-line bg-card text-cocoa shadow-[0_2px_0_0_var(--color-line),0_4px_10px_-6px_rgb(154_74_46/0.3)] transition group-active:translate-y-[2px] group-active:shadow-none"
					>
						<Icon name={a.icon} size={24} />
						{#if badge}
							<span
								class="absolute -top-1 -right-1 grid h-6 min-w-6 place-items-center rounded-full border-2 border-card bg-clay px-1 text-xs font-bold text-white"
								aria-hidden="true"
							>
								{badge > 9 ? '9+' : badge}
							</span>
						{/if}
					</span>
				</a>
			{/each}
		</nav>
	{/if}

	<div
		class="pointer-events-none absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-start gap-3 pr-24 pl-4"
	>
		{#if toast && !selected}
			<Toast message={toast} />
		{/if}
		{#if selected}
			<!-- item panel replaces the collect button while open -->
		{:else if data.wallet.claimable > 0}
			<form
				method="POST"
				action="?/collect"
				class="pointer-events-auto"
				use:enhance={() => {
					busy = true;
					from = collectButton?.getBoundingClientRect();
					return async ({ update, result }) => {
						// start the flight right away; the balance refreshes while the glimmers fly
						const n = result.type === 'success' ? Number(result.data?.collected ?? 0) : 0;
						if (n > 0) {
							burst(n);
							showToast(`+${glimmers(n)} collected`);
						}
						try {
							await update();
						} finally {
							busy = false;
						}
					};
				}}
			>
				<button
					bind:this={collectButton}
					class="collect flex items-center gap-2 rounded-full bg-clay px-5 py-3.5 font-heading text-lg font-semibold text-white shadow-[0_5px_0_0_var(--color-clay-dark)] transition active:translate-y-[5px] active:shadow-none disabled:opacity-60"
					disabled={busy}
				>
					<Icon name="gift" size={20} /> Collect <Glimmer size={22} animated />
					{data.wallet.claimable}
				</button>
			</form>
		{/if}
	</div>

	{#if selected}
		{@const up = selected.upgrade}
		{@const next = up?.next ?? null}
		<ItemSheet
			floating
			title={selected.name}
			price={next?.cost ?? null}
			priceMuted={!!next && (!next.ready || balance < next.cost)}
			description={!up || up.maxLevel === 1
				? 'This item has no upgrades.'
				: !next
					? 'Fully upgraded – it can’t get any cozier.'
					: `Upgrade to level ${next.level} for a new look.`}
			label="{selected.name}: upgrade"
		>
			{#snippet badge()}
				{#if up && up.maxLevel > 1}
					<p class="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-mocha">
						<span class="flex gap-1" aria-hidden="true">
							{#each Array.from({ length: up.maxLevel }, (_, i) => i) as i (i)}
								<span class={['h-2 w-2 rounded-full', i < up.level ? 'bg-mustard' : 'bg-line']}
								></span>
							{/each}
						</span>
						Level {up.level} of {up.maxLevel}
					</p>
				{/if}
			{/snippet}
			{#snippet details()}
				{#if selected.id === RECORD_PLAYER_ID}
					<!-- the record player plays vinyls: its own page with the vinyl store and collection -->
					<a
						href={resolve('/(app)/record-player')}
						class="mt-4 flex items-center gap-3 rounded-card bg-tile p-3 transition active:translate-y-[2px]"
					>
						<Vinyl
							vinyl={selected.vinyl ?? null}
							spinning={!!selected.vinyl}
							class="h-12 w-12 shrink-0"
						/>
						<span class="min-w-0 flex-1">
							<span class="block font-bold">
								{selected.vinyl ? selected.vinyl.title : 'No vinyl on the player'}
							</span>
							<span class="block text-sm text-mocha">
								{selected.vinyl
									? `by ${selected.vinyl.ngoName}. Tap to change.`
									: 'Visit the vinyl store'}
							</span>
						</span>
						<Icon name="next" size={20} class="shrink-0 text-mocha" />
					</a>
				{/if}
				{#if selected.exclusive}
					<NgoExclusive
						ngoName={selected.exclusive.ngoName}
						logoUrl={selected.exclusive.logoUrl}
						color={selected.exclusive.color}
						requiredMonths={selected.exclusive.requiredMonths}
					/>
				{/if}
				{#if next && !next.ready}
					<!-- same box as the loyalty progress in the purchase sheet -->
					<div class="mt-4 rounded-card bg-tile p-3">
						<div class="mb-1.5 flex justify-between gap-3 text-sm font-bold">
							<span>Building level {next.level}</span>
							<span class="text-mocha">
								{next.daysLeft}
								{next.daysLeft === 1 ? 'day' : 'days'} left
							</span>
						</div>
						<ProgressBar
							value={next.progress}
							color="var(--color-sage)"
							label="Building level {next.level}: {Math.round(next.progress * 100)}%"
						/>
					</div>
				{:else if next}
					<InfoLine icon="clock">
						{#if next.level < up!.maxLevel}
							Then level {next.level + 1} takes {BUILD_DAYS[next.level - 1]} days to build
						{:else}
							The last upgrade for this item
						{/if}{#if balance >= next.cost}
							. You’ll have {glimmers(balance - next.cost)} left.{/if}
					</InfoLine>
				{/if}
				{#if upgradeError}
					<p class="mt-3 font-bold text-clay" role="alert">{upgradeError}</p>
				{/if}
			{/snippet}
			{#snippet actions()}
				{#if !next}
					<Button variant="secondary" block disabled>
						<Icon name="check" size={18} />
						{up && up.maxLevel > 1 ? 'Fully upgraded' : 'No upgrades'}
					</Button>
				{:else if !next.ready}
					<Button block disabled>
						<Icon name="clock" size={18} /> Ready in {next.daysLeft}
						{next.daysLeft === 1 ? 'day' : 'days'}
					</Button>
				{:else if balance < next.cost}
					<Button block disabled>Need {glimmers(next.cost - balance)} more</Button>
				{:else}
					<form
						method="POST"
						action="?/upgrade"
						class="w-full"
						use:enhance={() => {
							const from = { url: selected.url, box: selected.box };
							upgrading = true;
							upgradeError = null;
							return async ({ update, result }) => {
								try {
									await update();
								} finally {
									upgrading = false;
								}
								const d =
									result.type === 'success' || result.type === 'failure' ? result.data : undefined;
								if (result.type === 'success' && typeof d?.upgraded === 'string') {
									const name = typeof d.name === 'string' ? d.name : 'Item';
									const level = Number(d.level);
									select(null);
									void glow(d.upgraded);
									void play({ id: d.upgraded, kind: 'upgrade', from, level });
									// let the camera arrive and the new look pop in first
									setTimeout(
										() => showToast(`${name} upgraded to level ${level}!`),
										prefersReducedMotion.current ? 0 : 1300
									);
								} else if (result.type === 'failure') {
									upgradeError =
										typeof d?.upgradeError === 'string' ? d.upgradeError : 'Upgrade failed.';
								}
							};
						}}
					>
						<input type="hidden" name="item" value={selected.id} />
						<Button type="submit" block disabled={upgrading}>
							Upgrade to level {next.level}
						</Button>
					</form>
				{/if}
				<Button variant="ghost" onclick={() => select(null)}>Not now</Button>
			{/snippet}
		</ItemSheet>
	{/if}

	{#each flying as f (f.id)}
		<span
			class="flyer pointer-events-none fixed z-50"
			style:left="{f.x}px"
			style:top="{f.y}px"
			style:--dx="{f.dx}px"
			style:--dy="{f.dy}px"
			style:animation-delay="{f.delay}ms"
			style:animation-duration="{FLIGHT_MS}ms"
		>
			<Glimmer size={22} />
		</span>
	{/each}
</main>

<style>
	/* Soft golden halo: there are glimmers waiting. A ring that only scales and fades, so the
	   pulse runs on the compositor instead of repainting a shadow every frame. */
	.collect {
		position: relative;
	}
	.collect::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		box-shadow: 0 0 0 8px rgb(242 181 68 / 0.35);
		opacity: 0;
		pointer-events: none;
		animation: halo 2.4s ease-in-out infinite;
	}
	@keyframes halo {
		0%,
		100% {
			opacity: 0;
			transform: scale(0.96);
		}
		50% {
			opacity: 1;
			transform: scale(1);
		}
	}
	.collect:active::after,
	.collect:disabled::after {
		animation: none;
	}
	.flyer {
		animation-name: fly;
		animation-timing-function: cubic-bezier(0.5, 0, 0.75, 0.4);
		animation-fill-mode: both;
	}
	@keyframes fly {
		0% {
			transform: translate(-50%, -50%) scale(0.4);
			opacity: 0;
		}
		15% {
			transform: translate(-50%, calc(-50% - 36px)) scale(1.2);
			opacity: 1;
		}
		90% {
			opacity: 1;
		}
		100% {
			transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.6) rotate(180deg);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.collect::after {
			animation: none;
		}
	}
</style>

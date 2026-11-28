<script lang="ts">
	import Coin from './Coin.svelte';

	let { amount }: { amount: number } = $props();
</script>

<span
	class="inline-flex items-center gap-2 rounded-full border-2 border-line bg-card px-4 py-1.5 font-heading text-base font-semibold"
	aria-label="{amount} tokens"
>
	<Coin size={18} />
	{amount}
</span>

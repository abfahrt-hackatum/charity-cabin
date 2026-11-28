<script lang="ts">
	/** Short confirmation at the bottom of the room (bought, upgraded, collected, welcome). */
	let { message }: { message: string } = $props();
</script>

<p
	class="toast-in pointer-events-auto rounded-card bg-cocoa px-4 py-3 text-sm font-bold text-cream shadow-warm"
	role="status"
>
	{message}
</p>

<style>
	.toast-in {
		animation: toast-in 0.25s ease-out;
	}
	@keyframes toast-in {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.toast-in {
			animation: none;
		}
	}
</style>

import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { fade, fly } from 'svelte/transition';

const reduce = () => prefersReducedMotion.current;

/** Slide content entering: rises and fades in (only fades with prefers-reduced-motion). */
export function rise(node: Element, { delay = 0, y = 36, duration = 700 } = {}) {
	return fly(node, {
		y: reduce() ? 0 : y,
		delay: reduce() ? 0 : delay,
		duration: reduce() ? 150 : duration,
		easing: cubicOut
	});
}

/** Slide content leaving: a quick fade, so the next slide can take over. */
export function leave(node: Element, { duration = 220 } = {}) {
	return fade(node, { duration: reduce() ? 0 : duration });
}

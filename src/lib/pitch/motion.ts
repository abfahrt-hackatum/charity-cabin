import { cubicIn, cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { fly } from 'svelte/transition';

const reduce = () => prefersReducedMotion.current;

/**
 * Slide change in two beats: the old slide is gone (LEAVE_MS) before anything of the new one
 * appears, so the audience clearly sees that the slide changed.
 */
const LEAVE_MS = 260;
const GAP_MS = 60;
export const SWAP_MS = LEAVE_MS + GAP_MS;

/**
 * Slide content entering: rises and fades in (only fades with prefers-reduced-motion). Starts
 * after the previous slide has left (SWAP_MS); `delay` staggers the parts after that.
 */
export function rise(node: Element, { delay = 0, y = 36, duration = 700 } = {}) {
	return fly(node, {
		y: reduce() ? 0 : y,
		delay: reduce() ? SWAP_MS : SWAP_MS + delay,
		duration: reduce() ? 150 : duration,
		easing: cubicOut
	});
}

/**
 * A whole slide arriving: drifts in from the side we are heading to (`dir` 1 = forward), while
 * its parts rise in one by one (see `rise`). Transform only, so it stays smooth.
 */
export function enter(_node: Element, { dir = 1 } = {}) {
	return {
		delay: SWAP_MS,
		duration: reduce() ? 0 : 750,
		easing: cubicOut,
		// hidden until its turn (also parts without their own `rise`), then a quick fade in
		css: (t: number) =>
			`opacity: ${Math.min(1, t * 5)}; transform: translateX(${(1 - t) * 90 * dir}px)`
	};
}

/** A whole slide leaving: a quick fade while it drifts the other way. */
export function leave(_node: Element, { dir = 1, duration = LEAVE_MS } = {}) {
	return {
		duration: reduce() ? 0 : duration,
		easing: cubicIn,
		css: (t: number, u: number) => `opacity: ${t}; transform: translateX(${-u * 60 * dir}px)`
	};
}

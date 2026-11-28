import { quintOut } from 'svelte/easing';
import type { Attachment } from 'svelte/attachments';

/** Space left above a section heading after snapping to it. */
const MARGIN = 16;
const DURATION = 700;
/** A wheel gesture ends after this long without wheel events (trackpads keep sending inertia). */
const QUIET_MS = 200;

/**
 * Mouse wheel and trackpad scrolling on a page of sections: one small scroll glides to the next
 * (or previous) `<section>` child of the element, or back to the top, so each part of the page
 * comes into view whole (handy in the pitch demo). Sections taller than the screen scroll normally
 * until the next one is close. Touch scrolling stays native; with prefers-reduced-motion it jumps.
 */
export const sectionSnap: Attachment<HTMLElement> = (root) => {
	let animating = false;
	let swallowing = false;
	let lastWheel = 0;
	let frame = 0;

	/** Scroll positions to stop at: the top of the page and each section, in order. */
	function stops() {
		const max = document.documentElement.scrollHeight - innerHeight;
		const tops = [...root.querySelectorAll(':scope > section')].map((s) =>
			Math.min(max, Math.max(0, s.getBoundingClientRect().top + scrollY - MARGIN))
		);
		// stops close together (the first section right under the header) count as one
		return [0, ...tops].filter((p, i, all) => i === 0 || p > all[i - 1] + 120);
	}

	function target(dir: number) {
		const y = scrollY;
		const all = stops();
		const next = dir > 0 ? all.find((p) => p > y + 4) : all.findLast((p) => p < y - 4);
		// far away: the current section is taller than the screen, so let it scroll normally
		if (next === undefined || Math.abs(next - y) > innerHeight * 0.9) return null;
		return next;
	}

	function glide(to: number) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			scrollTo(0, to);
			return;
		}
		const from = scrollY;
		const start = performance.now();
		animating = true;
		const step = (now: number) => {
			const t = Math.min(1, (now - start) / DURATION);
			scrollTo(0, from + (to - from) * quintOut(t));
			if (t < 1) frame = requestAnimationFrame(step);
			else animating = false;
		};
		frame = requestAnimationFrame(step);
	}

	function onWheel(e: WheelEvent) {
		// pinch zoom and sideways scrolling (carousels) stay untouched
		if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.deltaY === 0) return;
		const now = performance.now();
		const quiet = now - lastWheel > QUIET_MS;
		lastWheel = now;
		// one gesture, one glide: swallow the rest of it (and its inertia)
		if (animating || (swallowing && !quiet)) {
			e.preventDefault();
			return;
		}
		swallowing = false;
		const to = target(Math.sign(e.deltaY));
		if (to === null) return;
		e.preventDefault();
		swallowing = true;
		glide(to);
	}

	addEventListener('wheel', onWheel, { passive: false });
	return () => {
		removeEventListener('wheel', onWheel);
		cancelAnimationFrame(frame);
	};
};

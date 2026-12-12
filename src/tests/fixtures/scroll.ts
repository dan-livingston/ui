import { expect } from 'vitest';
import { addToBody } from './add-to-body.js';

/**
 * Makes the page scrollable both ways and scrolls it partway, so a key the browser scrolls with
 * moves it either way. Returns the scroll position.
 */
export function scrolledPage() {
	addToBody('<div style="block-size: 300vh; inline-size: 300vw"></div>');
	const scroller = document.scrollingElement!;
	scroller.scrollTo(200, 200);
	return () => [scroller.scrollLeft, scroller.scrollTop];
}

/**
 * Makes the page scrollable from the top, for a key the browser would scroll it with. Returns a
 * check that the page hasn't scrolled.
 */
export function unscrolledPage() {
	addToBody('<div style="block-size: 300vh"></div>');
	return async () => {
		// The browser scrolls a frame or more after the key, so give it time to start.
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		expect(document.scrollingElement!.scrollTop).toBe(0);
	};
}

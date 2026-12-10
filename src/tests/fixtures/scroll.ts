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

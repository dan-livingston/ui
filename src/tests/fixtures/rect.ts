import { expect } from 'vitest';

/** The element's box on screen. */
export const rect = (element: Element) => element.getBoundingClientRect();

/** The element's box on screen inside its border, where its positioned content sits. */
export function innerRect(element: Element) {
	const outer = rect(element);
	const left = outer.left + element.clientLeft;
	const top = outer.top + element.clientTop;
	const { clientWidth: width, clientHeight: height } = element;
	return { left, top, width, height, right: left + width, bottom: top + height };
}

/** Asserts `item` is wholly inside the visible box of `container`, the list it scrolls within. */
export function expectScrolledIntoView(item: Element, container: Element): void {
	const box = rect(container);
	expect(rect(item).top).toBeGreaterThanOrEqual(box.top);
	expect(rect(item).bottom).toBeLessThanOrEqual(box.bottom);
}

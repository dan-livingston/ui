import { expect } from 'vitest';

/** The element's box on screen. */
export const rect = (element: Element) => element.getBoundingClientRect();

/** Expects `element` to be a pointer target at least 24 by 24 CSS pixels, as WCAG 2.5.8 asks. */
export function expectMinimumTarget(element: Element): void {
	const { width, height } = rect(element);
	expect(width).toBeGreaterThanOrEqual(24);
	expect(height).toBeGreaterThanOrEqual(24);
}

/** The box on screen of the text in `node`, rather than its element's own box. */
export function textRect(node: Node) {
	const range = document.createRange();
	range.selectNodeContents(node);
	return range.getBoundingClientRect();
}

/**
 * The box on screen of the label in `element`, such as a button's: its first text node with
 * anything but whitespace, without the icons beside it.
 */
export function labelTextRect(element: Element) {
	const label = [...element.childNodes].find(
		(node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
	);
	expect(label).toBeDefined();
	return textRect(label!);
}

export /**
 * The halves of a sort button's arrow icon its drawn paths take up, top first: `up` above its
 * middle, `down` below.
 */
function drawnArrows(button: Element): string[] {
	const icon = button.querySelector('svg')!;
	const middle = (rect(icon).top + rect(icon).bottom) / 2;
	return [...icon.children]
		.map(rect)
		.toSorted((a, b) => a.top - b.top)
		.map((box) => (box.bottom <= middle ? 'up' : box.top >= middle ? 'down' : 'across'));
}

/** The element's box on screen inside its border, where its positioned content sits. */
export function innerRect(element: Element) {
	const outer = rect(element);
	const left = outer.left + element.clientLeft;
	const top = outer.top + element.clientTop;
	const { clientWidth: width, clientHeight: height } = element;
	return { left, top, width, height, right: left + width, bottom: top + height };
}

/**
 * The point `fraction` of the way along the inside of `track`, from its left, or for a vertical
 * track its bottom, centred across it.
 */
export function pointAlong(track: Element, fraction: number, orientation = 'horizontal') {
	const inner = innerRect(track);
	return orientation === 'vertical'
		? { x: inner.left + inner.width / 2, y: inner.top + inner.height * (1 - fraction) }
		: { x: inner.left + inner.width * fraction, y: inner.top + inner.height / 2 };
}

/** Asserts `item` is wholly inside the visible box of `container`, the list it scrolls within. */
export function expectScrolledIntoView(item: Element, container: Element): void {
	const box = rect(container);
	expect(rect(item).top).toBeGreaterThanOrEqual(box.top);
	expect(rect(item).bottom).toBeLessThanOrEqual(box.bottom);
}

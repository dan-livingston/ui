import { expect } from 'vitest';

/** The element's box on screen. */
export const rect = (element: Element) => element.getBoundingClientRect();

/** How far down the screen the middle of `box` is. */
export const middleOf = (box: DOMRect) => (box.top + box.bottom) / 2;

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

/** The box on screen of the first line of the text in `node`. */
export function firstLineRect(node: Node) {
	const range = document.createRange();
	range.selectNodeContents(node);
	return range.getClientRects()[0];
}

/**
 * The label in `element`, such as a button's: its first text node with anything but whitespace,
 * without the icons beside it.
 */
export function labelText(element: Element): Node {
	const label = [...element.childNodes].find(
		(node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
	);
	expect(label).toBeDefined();
	return label!;
}

/** The box on screen of the label in `element`, without the icons beside it. */
export const labelTextRect = (element: Element) => textRect(labelText(element));

export /**
 * The halves of a sort button's arrow icon its drawn paths take up, top first: `up` above its
 * middle, `down` below.
 */
function drawnArrows(button: Element): string[] {
	const icon = button.querySelector('svg')!;
	const middle = middleOf(rect(icon));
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

/**
 * The box on screen from the baseline to the cap height of the line `node` ends on: a text node's
 * last line, or an element's, where a probe added after its content would sit.
 */
export function capRect(node: Node) {
	const probe = document.createElement('span');
	probe.style.cssText = 'display: inline-block; block-size: 1cap';
	if (node.nodeType !== Node.TEXT_NODE) {
		node.appendChild(probe);
		const box = rect(probe);
		probe.remove();
		return box;
	}
	// A wrapper keeps the probe in the text's line where the text is a flex item of its own.
	const wrapper = document.createElement('span');
	node.parentNode!.replaceChild(wrapper, node);
	wrapper.append(node, probe);
	const box = rect(probe);
	wrapper.replaceWith(node);
	return box;
}

/** The width inside the element's padding, where its in-flow content lays out. */
export function contentWidth(element: Element) {
	const style = getComputedStyle(element);
	return (
		element.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd)
	);
}

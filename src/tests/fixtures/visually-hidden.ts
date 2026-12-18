import { expect } from 'vitest';
import { rect } from './rect.js';

/**
 * Asserts `element` takes the look of `visually-hidden.css`: clipped out of sight, at most 1px, and
 * placed against `holder`, the element around it that the component positions, so it scrolls with
 * the component.
 */
export function expectVisuallyHidden(element: Element, holder: Element): void {
	const box = rect(element);
	expect(box.width).toBeLessThanOrEqual(1);
	expect(box.height).toBeLessThanOrEqual(1);
	expect(getComputedStyle(element).clipPath).toBe('inset(50%)');
	expect((element as HTMLElement).offsetParent).toBe(holder);
}

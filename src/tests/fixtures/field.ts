import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';
import { expectAccentFocusRing, overrideAccent } from './accent.js';
import { focusByTab } from './focus.js';
import { rect } from './rect.js';
import { overrideToken } from './tokens.js';

/**
 * Expects `root`, a form field's root, to take the layout field.css gives every field: its parts
 * stacked in a grid column with the field's gap, filling its container, shrinking below the field's
 * minimum width only where the container is narrower, and keeping that minimum where it's sized to
 * its content, as a flex item is.
 */
export function expectFieldLayout(root: Element): void {
	overrideToken('--ui-space-1', '5px');
	overrideToken('--ui-field-min-inline-size', '321px');

	const style = getComputedStyle(root);
	expect([style.display, style.rowGap]).toEqual(['grid', '5px']);

	const container = root.parentElement!;
	const own = container.style.cssText;
	const widthIn = (css: string) => {
		container.style.cssText = css;
		return rect(root).width;
	};
	try {
		expect(widthIn('inline-size: 600px')).toBe(600);
		expect(widthIn('inline-size: 200px')).toBe(200);
		// Its control shrinks with it, rather than spilling out of its box.
		expect(root.scrollWidth).toBeLessThanOrEqual(200);
		expect(widthIn('display: flex; inline-size: 600px')).toBeGreaterThanOrEqual(321);
	} finally {
		container.style.cssText = own;
	}
}

/**
 * Expects `frame`, the element that draws a field's control, to take the frame field.css gives every
 * field: border, corners and background from the tokens.
 */
export function expectFieldFrame(frame: Element): void {
	overrideToken('--ui-border-width', '3px');
	overrideToken('--ui-color-border', 'oklch(50% 0.1 200)');
	overrideToken('--ui-radius-md', '9px');
	overrideToken('--ui-color-bg', 'oklch(97% 0.01 100)');

	const style = getComputedStyle(frame);
	expect([
		style.boxSizing,
		style.borderTopStyle,
		style.borderTopWidth,
		style.borderTopColor,
		style.borderStartStartRadius,
		style.backgroundColor
	]).toEqual(['border-box', 'solid', '3px', 'oklch(0.5 0.1 200)', '9px', 'oklch(0.97 0.01 100)']);
}

/**
 * Expects `frame`, the first tab stop on the page, to draw the focus ring field.css gives every field
 * once Tab reaches it: in the accent color, clear of the border.
 */
export async function expectFieldFocusRing(frame: Locator): Promise<void> {
	overrideAccent();
	overrideToken('--ui-border-width', '3px');

	await focusByTab(frame);

	expectAccentFocusRing(frame.element());
	expect(getComputedStyle(frame.element()).outlineOffset).toBe('3px');
}

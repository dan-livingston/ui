import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';
import { expectAccentFocusRing, overrideAccent } from './accent.js';
import { focusByTab } from './focus.js';
import { overrideToken } from './tokens.js';

/**
 * Expects `root`, a form field's root, to take the layout field.css gives every field: its parts
 * stacked in a grid column with the field's gap, at least the field's minimum width.
 */
export function expectFieldLayout(root: Element): void {
	overrideToken('--ui-space-1', '5px');
	overrideToken('--ui-field-min-inline-size', '321px');

	const style = getComputedStyle(root);
	expect([style.display, style.rowGap, style.minInlineSize]).toEqual([
		'inline-grid',
		'5px',
		'321px'
	]);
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

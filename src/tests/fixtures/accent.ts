import { expect } from 'vitest';
import { userEvent, type Locator } from 'vitest/browser';
import { resolvedColor } from './system-colors.js';
import { overrideToken } from './tokens.js';

/** The accent `overrideAccent` sets, distinct from the default so a hard-coded color can't pass. */
const accent = 'oklch(50% 0.2 140)';

/** The computed background color of `element`. */
export const background = (element: Element) => getComputedStyle(element).backgroundColor;

/** Overrides `--ui-color-accent` on the page's root until the current test finishes. */
export function overrideAccent(): void {
	overrideToken('--ui-color-accent', accent);
}

/** Expects `element`, which has focus, to draw a solid focus ring in the accent `overrideAccent` sets. */
export function expectAccentFocusRing(element: Element): void {
	const style = getComputedStyle(element);
	expect(style.outlineStyle).toBe('solid');
	expect(style.outlineColor).toBe('oklch(0.5 0.2 140)');
}

/**
 * Expects `button` to be transparent at rest and tinted with the accent `overrideAccent` sets once
 * hovered, as every borderless button in the library is.
 */
export async function expectAccentHoverTint(button: Locator): Promise<void> {
	expect(getComputedStyle(button.element()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
	await userEvent.hover(button);
	expect(getComputedStyle(button.element()).backgroundColor).toBe(
		resolvedColor(`color-mix(in oklch, ${accent} 10%, var(--ui-color-bg))`)
	);
}

/**
 * Expects `highlighted` to be tinted with the accent `overrideAccent` sets and `other` to stay
 * transparent, as surface.css highlights the item the keyboard or pointer is on in every popup list.
 */
export function expectAccentHighlight(highlighted: Element, other: Element): void {
	expect(getComputedStyle(highlighted).backgroundColor).toBe(
		resolvedColor(`color-mix(in oklch, ${accent} 15%, transparent)`)
	);
	expect(getComputedStyle(other).backgroundColor).toBe('rgba(0, 0, 0, 0)');
}

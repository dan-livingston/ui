import { expect, onTestFinished } from 'vitest';

/** Overrides a design token on the page's root until the current test finishes. */
export function overrideToken(token: string, value: string): void {
	document.documentElement.style.setProperty(token, value);
	onTestFinished(() => {
		document.documentElement.style.removeProperty(token);
	});
}

/**
 * Expects `heading` to be set in the heading tokens' defaults, then in the values an override of
 * each one gives it, as every component's heading is.
 */
export function expectHeadingTokens(heading: Element): void {
	const style = () => getComputedStyle(heading);
	expect(style().fontSize).toBe('18px');
	expect(style().fontWeight).toBe('600');
	expect(parseFloat(style().lineHeight)).toBeCloseTo(18 * 1.4);

	overrideToken('--ui-font-size-heading', '20px');
	overrideToken('--ui-font-weight-heading', '700');
	overrideToken('--ui-line-height-heading', '1.5');

	expect(style().fontSize).toBe('20px');
	expect(style().fontWeight).toBe('700');
	expect(style().lineHeight).toBe('30px');
}

/**
 * Expects `enabled` and `disabled`, a listbox's options, to take the look surface.css gives every
 * option: padding and corners from the tokens, and a disabled one faded and refusing the pointer.
 */
export function expectOptionLook(enabled: Element, disabled: Element): void {
	overrideToken('--ui-space-2', '11px');
	overrideToken('--ui-radius-sm', '7px');
	overrideToken('--ui-opacity-disabled', '0.3');

	const style = getComputedStyle(enabled);
	expect([style.paddingBlockStart, style.paddingInlineEnd, style.borderStartStartRadius]).toEqual([
		'11px',
		'11px',
		'7px'
	]);
	expect(style.cursor).toBe('pointer');
	const faded = getComputedStyle(disabled);
	expect([faded.opacity, faded.cursor]).toEqual(['0.3', 'not-allowed']);
}

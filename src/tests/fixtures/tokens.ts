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

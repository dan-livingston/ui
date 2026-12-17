import { expect, onTestFinished } from 'vitest';
import { commands } from 'vitest/browser';
import { parseOklch, type Oklch } from './oklch.js';

/** Emulates forced colors mode (Windows High Contrast) until the current test finishes. */
export async function forceColors(): Promise<void> {
	await commands.emulateMedia({ forcedColors: 'active' });
	onTestFinished(() => commands.emulateMedia({ forcedColors: 'none' }));
}

/** Expects `element`, which has focus, to keep a solid 2px focus ring, as forced colors mode needs. */
export function expectForcedFocusRing(element: Element): void {
	const { outlineStyle, outlineWidth } = getComputedStyle(element);
	expect([outlineStyle, outlineWidth]).toEqual(['solid', '2px']);
}

/** The colors the given system color keywords resolve to on this page. */
export function systemColors(...keywords: string[]): string[] {
	return keywords.map((keyword) => resolvedColor(keyword));
}

/** Measures `read` on a block on the page styled with `style`, then removes it. */
function probe<T>(style: Partial<CSSStyleDeclaration>, read: (probe: HTMLElement) => T): T {
	const element = document.body.appendChild(document.createElement('div'));
	Object.assign(element.style, style);
	const result = read(element);
	element.remove();
	return result;
}

/** The color `value`, such as a `light-dark()` color, resolves to under `scheme`, or the page's own. */
export function resolvedColor(value: string, scheme?: 'light' | 'dark'): string {
	return probe(
		{ color: value, ...(scheme && { colorScheme: scheme }) },
		(element) => getComputedStyle(element).color
	);
}

/** The OKLCH lightness, chroma and hue the color `value` resolves to under `scheme`, or the page's own. */
export function resolvedOklch(value: string, scheme?: 'light' | 'dark'): Oklch {
	return parseOklch(resolvedColor(`oklch(from ${value} l c h)`, scheme));
}

/** The OKLCH hue the color `value` resolves to under `scheme`, or the page's own. */
export const resolvedHue = (value: string, scheme?: 'light' | 'dark') =>
	resolvedOklch(value, scheme)[2];

/** The width in pixels the length `value`, such as `var(--ui-field-min-inline-size)`, resolves to. */
export function resolvedLength(value: string): number {
	return probe({ inlineSize: value }, (element) => element.getBoundingClientRect().width);
}

import { addToBody } from './add-to-body.js';

/** A wrapper on the page in a font no component sets itself, until the current test finishes. */
export const fontWrapper = () =>
	addToBody('<div style="font: italic 23px serif"></div>') as HTMLElement;

/** A wrapper on the page in a font large enough to show misplacements under a pixel at normal sizes. */
export const largeFontWrapper = () =>
	addToBody('<div style="font: 48px serif"></div>') as HTMLElement;

/**
 * The fonts a text-sized icon is checked in, for `it.each`: the component's own, one it inherits,
 * and one large enough to show misplacements under a pixel.
 */
export const textSizedIconFonts = [
	['its own font', undefined],
	['a surrounding font', fontWrapper],
	['a large font', largeFontWrapper]
] as const;

/** The font properties an element inherits from its surroundings. */
export function fontOf(element: Element): string[] {
	const { fontFamily, fontSize, fontStyle } = getComputedStyle(element);
	return [fontFamily, fontSize, fontStyle];
}

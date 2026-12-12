import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import { arrowSteps } from '../list-navigation/list-navigation.js';
import { clamp } from '../range/range.js';

/** A color as hue, saturation and brightness (HSV), the model the picker's area and hue slider move through. */
export interface Hsv {
	/** From 0 to 360 degrees, where 0 and 360 are both red. */
	hue: number;
	/** From 0, gray, to 100, the full hue. */
	saturation: number;
	/** From 0, black, to 100. */
	brightness: number;
}

/** The value a color picker holds without a valid one, as a native color input does. */
export const defaultColor = '#000000';

/**
 * `text` as a lowercase `#rrggbb` color, or undefined when it isn't one. Takes three or six hex
 * digits, with or without the `#`, around any spaces.
 */
export function parseHex(text: string | undefined): string | undefined {
	const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text?.trim() ?? '')?.[1].toLowerCase();
	if (!digits) return undefined;
	const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
	return `#${full}`;
}

/** The red, green and blue channels of a `#rrggbb` color, each from 0 to 1. */
function channels(hex: string): [number, number, number] {
	return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255) as [
		number,
		number,
		number
	];
}

const byte = (channel: number) =>
	Math.round(clamp(channel, 0, 1) * 255)
		.toString(16)
		.padStart(2, '0');

/** The `#rrggbb` color `hsv` names. */
export function hexOf({ hue, saturation, brightness }: Hsv): string {
	const value = clamp(brightness, 0, 100) / 100;
	const chroma = value * (clamp(saturation, 0, 100) / 100);
	const sector = (((hue % 360) + 360) % 360) / 60;
	const second = chroma * (1 - Math.abs((sector % 2) - 1));
	const [red, green, blue] = [
		[chroma, second, 0],
		[second, chroma, 0],
		[0, chroma, second],
		[0, second, chroma],
		[second, 0, chroma],
		[chroma, 0, second]
	][Math.floor(sector)];
	const base = value - chroma;
	return `#${byte(red + base)}${byte(green + base)}${byte(blue + base)}`;
}

/**
 * The HSV of a `#rrggbb` color. A gray has no hue and black no saturation either, so those come
 * from `fallback`, the color shown before, which keeps the hue slider where the user left it.
 */
export function hsvOf(hex: string, fallback?: Hsv): Hsv {
	const [red, green, blue] = channels(hex);
	const max = Math.max(red, green, blue);
	const chroma = max - Math.min(red, green, blue);
	const brightness = max * 100;
	if (chroma === 0) {
		return {
			hue: fallback?.hue ?? 0,
			saturation: max === 0 ? (fallback?.saturation ?? 0) : 0,
			brightness
		};
	}
	const sector =
		max === red
			? ((green - blue) / chroma + 6) % 6
			: max === green
				? (blue - red) / chroma + 2
				: (red - green) / chroma + 4;
	return { hue: sector * 60, saturation: (chroma / max) * 100, brightness };
}

const linear = (channel: number) =>
	channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

/**
 * A `#rrggbb` color written as `oklch()`, the form the library styles with. A gray gets the hue
 * `none`. Uses the sRGB to OKLab matrices from https://bottosson.github.io/posts/oklab/.
 */
export function oklchOf(hex: string): string {
	const [red, green, blue] = channels(hex).map(linear);
	const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
	const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
	const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
	const lightness = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
	const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
	const b = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
	const chroma = Math.hypot(a, b);
	const round = (number: number, places: number) => Number(number.toFixed(places));
	if (round(chroma, 4) === 0) return `oklch(${round(lightness * 100, 2)}% 0 none)`;
	const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
	return `oklch(${round(lightness * 100, 2)}% ${round(chroma, 4)} ${round(hue, 2)})`;
}

/** The color at `hue` at full saturation and brightness, which the area shades. */
export const pureHue = (hue: number) => hexOf({ hue, saturation: 100, brightness: 100 });

/** How far Page Up and Page Down move brightness in the area. */
const areaPageStep = 10;

/**
 * The saturation and brightness `key` moves the area to from `hsv`, rounded to whole percents, or
 * undefined when the key doesn't move it. Right Arrow raises saturation, except in right-to-left
 * text, where its end is at the left; Up Arrow raises brightness. Page Up and Page Down move
 * brightness by ten, and Home and End take saturation to either end.
 */
export function areaForKey(key: string, hsv: Hsv, direction: string): Hsv | undefined {
	const saturation = Math.round(hsv.saturation);
	const brightness = Math.round(hsv.brightness);
	const moved = (next: Partial<Hsv>): Hsv => {
		const result = { hue: hsv.hue, saturation, brightness, ...next };
		return {
			...result,
			saturation: clamp(result.saturation, 0, 100),
			brightness: clamp(result.brightness, 0, 100)
		};
	};
	const across = arrowSteps('horizontal', direction).get(key);
	if (across !== undefined) return moved({ saturation: saturation + across });
	// The vertical steps run down a list; brightness rises up the area.
	const up = arrowSteps('vertical', direction).get(key);
	if (up !== undefined) return moved({ brightness: brightness - up });
	switch (key) {
		case 'PageUp':
			return moved({ brightness: brightness + areaPageStep });
		case 'PageDown':
			return moved({ brightness: brightness - areaPageStep });
		case 'Home':
			return moved({ saturation: 0 });
		case 'End':
			return moved({ saturation: 100 });
		default:
			return undefined;
	}
}

/** Attributes ColorPicker sets on its group itself; consumers can't override them. */
type OwnedGroupAttribute = 'role' | 'children' | `bind:${string}`;

interface ColorPickerOwnProps {
	/** Names the picker as a whole: the group of its area, hue slider and hex field. */
	label: string;
	/** The accessible name of the area that sets saturation and brightness, such as "Saturation and brightness". */
	areaLabel: string;
	/** The accessible name of the hue slider. */
	hueLabel: string;
	/** The visible label of the text field that takes a hex color. */
	hexLabel: string;
	/**
	 * Puts the area's position, two percentages, in words that name both, such as "40% saturation,
	 * 80% brightness", for screen readers to announce.
	 */
	areaValueText: (saturation: number, brightness: number) => string;
	/** Puts the hue, in degrees, in words, such as "200 degrees", for screen readers to announce. */
	hueValueText: (hue: number) => string;
	/**
	 * The color as `#rrggbb`, the form a native color input's value takes. Three digits and capitals
	 * are read too; a value that isn't a hex color falls back to black, as a native color input's
	 * does. A color the picker sets is always six lowercase digits.
	 */
	value?: string;
	name?: string;
	form?: string;
	description?: string;
	/** Marks the picker's controls invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	onchange?: (value: string) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the group around the picker's controls. */
export interface ColorPickerProps
	extends
		ColorPickerOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedGroupAttribute | keyof ColorPickerOwnProps> {}

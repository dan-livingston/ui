import { describe, expect, it } from 'vitest';
import { colorTokens } from '../fixtures/css.js';

type Oklch = [l: number, c: number, h: number];

/** The OKLCH color in a literal `oklch(L% C H)`, lightness as a fraction and a `none` hue as 0. */
function parseOklch(value: string): Oklch {
	const match = /^oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+|none)\s*(?:\/[^)]*)?\)$/.exec(
		value.trim()
	);
	if (!match) throw new Error(`not an oklch() literal: ${value}`);
	return [Number(match[1]) / 100, Number(match[2]), match[3] === 'none' ? 0 : Number(match[3])];
}

/** WCAG relative luminance, clipping to sRGB as a screen does. Conversion from https://bottosson.github.io/posts/oklab/. */
function luminance([l, c, h]: Oklch): number {
	const a = c * Math.cos((h * Math.PI) / 180);
	const b = c * Math.sin((h * Math.PI) / 180);
	const lms = [
		(l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
		(l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
		(l - 0.0894841775 * a - 1.291485548 * b) ** 3
	];
	const rgb = [
		4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2],
		-1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2],
		-0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2]
	].map((channel) => Math.min(1, Math.max(0, channel)));
	return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrast(one: Oklch, other: Oklch): number {
	const [lighter, darker] = [luminance(one), luminance(other)].sort((x, y) => y - x);
	return (lighter + 0.05) / (darker + 0.05);
}

/** Colors that mark a control's boundary or state, which WCAG 1.4.11 holds to 3:1 against the surface. axe checks only text. */
const nonTextColors = ['--ui-color-border', '--ui-color-accent', '--ui-color-danger'];

const tokens = new Map(
	colorTokens().map(({ property, light, dark }) => [
		property,
		light && dark ? { light: parseOklch(light), dark: parseOklch(dark) } : undefined
	])
);

describe('contrast', () => {
	it('measures contrast as WCAG does', () => {
		expect(contrast([1, 0, 0], [0, 0, 0])).toBeCloseTo(21);
		expect(contrast([0.649, 0.015, 262], [1, 0, 0])).toBeCloseTo(3.25, 1);
		// Saturated references (sRGB red and blue against white), so hue and chroma errors show.
		expect(contrast([0.62796, 0.25768, 29.234], [1, 0, 0])).toBeCloseTo(4.0, 1);
		expect(contrast([0.45201, 0.31321, 264.052], [1, 0, 0])).toBeCloseTo(8.59, 1);
	});

	const schemes = ['light', 'dark'] as const;
	const cases = nonTextColors.flatMap((name) =>
		schemes.map((scheme): [string, (typeof schemes)[number]] => [name, scheme])
	);

	it.each(cases)('%s contrasts 3:1 with --ui-color-bg in %s', (name, scheme) => {
		const color = tokens.get(name);
		const bg = tokens.get('--ui-color-bg');
		expect(color).toBeDefined();
		expect(bg).toBeDefined();
		if (color && bg) expect(contrast(color[scheme], bg[scheme])).toBeGreaterThanOrEqual(3);
	});
});

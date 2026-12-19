import { describe, expect, it } from 'vitest';
import { colorTokens } from '../fixtures/css.js';
import { parseOklch, type Oklch } from '../fixtures/oklch.js';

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

/**
 * `color-mix(in oklch, one share, other)`: each channel interpolated, hue along the shorter arc. An
 * achromatic color's hue is powerless (written `none`), so the mix takes the other color's hue.
 */
function mix(one: Oklch, share: number, other: Oklch): Oklch {
	const hueOne = one[1] === 0 ? other[2] : one[2];
	const hueOther = other[1] === 0 ? one[2] : other[2];
	const arc = ((hueOne - hueOther + 540) % 360) - 180;
	return [
		one[0] * share + other[0] * (1 - share),
		one[1] * share + other[1] * (1 - share),
		(hueOther + arc * share + 360) % 360
	];
}

/** Colors that mark a control's boundary or state, which WCAG 1.4.11 holds to 3:1 against the surface. */
const nonTextColors = [
	'--ui-color-border',
	'--ui-color-accent',
	'--ui-color-success',
	'--ui-color-warning',
	'--ui-color-danger'
];

/**
 * A color components paint: a token, a tint `color-mix(in oklch, var(token) N%,
 * var(--ui-color-bg))`, or a hovered fill, Button's `color-mix(in oklch, var(token) 85%,
 * oklch(from var(--ui-color-fg) l 0 none))`. A tint mixed with `transparent` instead (a highlighted
 * option, a selected tree row) lands close to the same color over the page's background.
 */
type Paint = string | { tint: string; percent: number } | { hovered: string };

const accentTint = (percent: number): Paint => ({ tint: '--ui-color-accent', percent });

const surfaces: Paint[] = ['--ui-color-bg', accentTint(10)];

/**
 * The text colors components set on each surface they paint, held to WCAG 1.4.3's 4.5:1 in every
 * theme and scheme. Axe checks each component's forced-dark story in the light pass, and these pairs
 * cover the states that story doesn't show, so `storybook-dark` renders only the stories tagged
 * `dark`. Add a pair here when a component paints a new one.
 */
const textPairs: [text: string, surfaces: Paint[]][] = [
	// The 15% accent tint is Avatar's and a highlighted option's, the 20% a range's inner dates.
	// Badge's toned variants take a 15% tint of their tone, and CodeBlock's code a 3% tint of the text.
	[
		'--ui-color-fg',
		[
			...surfaces,
			{ tint: '--ui-color-fg', percent: 3 },
			accentTint(15),
			accentTint(20),
			{ tint: '--ui-color-success', percent: 15 },
			{ tint: '--ui-color-warning', percent: 15 },
			{ tint: '--ui-color-danger', percent: 15 }
		]
	],
	// Descriptions, errors, links and the current page, on the page or a hovered item's 10% tint;
	// NavList's trailing content on its current page's 15% tint too.
	['--ui-color-fg-muted', [...surfaces, accentTint(15)]],
	['--ui-color-danger', surfaces],
	['--ui-color-accent', surfaces],
	// Selected and pressed items, the tooltip, and primary and danger buttons, at rest and hovered.
	[
		'--ui-color-bg',
		[
			'--ui-color-accent',
			'--ui-color-fg',
			'--ui-color-danger',
			{ hovered: '--ui-color-accent' },
			{ hovered: '--ui-color-danger' }
		]
	]
];

type Scheme = 'light' | 'dark';
type Palette = Map<string, Record<Scheme, Oklch>>;

function palette(file?: string): Palette {
	return new Map(
		colorTokens(file).flatMap(({ property, light, dark }) =>
			light && dark ? [[property, { light: parseOklch(light), dark: parseOklch(dark) }]] : []
		)
	);
}

const library = palette();
// The stories' brand theme, the only color overrides in `themes.css`, over the library's tokens.
const themes: Record<string, Palette> = {
	library,
	brand: new Map([...library, ...palette('src/stories/themes.css')])
};

function resolve(colors: Palette, paint: Paint, scheme: Scheme): Oklch | undefined {
	if (typeof paint === 'string') return colors.get(paint)?.[scheme];
	if ('hovered' in paint) {
		const fill = colors.get(paint.hovered)?.[scheme];
		const fg = colors.get('--ui-color-fg')?.[scheme];
		return fill && fg && mix(fill, 0.85, [fg[0], 0, 0]);
	}
	const tone = colors.get(paint.tint)?.[scheme];
	const bg = colors.get('--ui-color-bg')?.[scheme];
	return tone && bg && mix(tone, paint.percent / 100, bg);
}

function describePaint(paint: Paint): string {
	if (typeof paint === 'string') return paint;
	return 'hovered' in paint
		? `hovered ${paint.hovered}`
		: `the ${paint.percent}% ${paint.tint} tint`;
}

const schemes = ['light', 'dark'] as const;

describe('contrast', () => {
	it('measures contrast as WCAG does', () => {
		expect(contrast([1, 0, 0], [0, 0, 0])).toBeCloseTo(21);
		expect(contrast([0.649, 0.015, 262], [1, 0, 0])).toBeCloseTo(3.25, 1);
		// Saturated references (sRGB red and blue against white), so hue and chroma errors show.
		expect(contrast([0.62796, 0.25768, 29.234], [1, 0, 0])).toBeCloseTo(4.0, 1);
		expect(contrast([0.45201, 0.31321, 264.052], [1, 0, 0])).toBeCloseTo(8.59, 1);
	});

	it('mixes as color-mix in oklch does', () => {
		// White's hue is powerless, so the mix keeps the accent's.
		const [l, c, h] = mix([0.5, 0.2, 260], 0.1, [1, 0, 0]);
		expect(l).toBeCloseTo(0.95);
		expect(c).toBeCloseTo(0.02);
		expect(h).toBeCloseTo(260);
		// Across 0°, along the shorter arc.
		expect(mix([0.5, 0.1, 350], 0.5, [0.5, 0.1, 30])[2]).toBeCloseTo(10);
	});

	const cases = Object.keys(themes).flatMap((theme) =>
		schemes.map((scheme): [string, Scheme] => [theme, scheme])
	);

	describe.each(cases)('%s theme in %s', (theme, scheme) => {
		const colors = themes[theme];

		it.each(nonTextColors)('%s contrasts 3:1 with --ui-color-bg', (name) => {
			const color = resolve(colors, name, scheme);
			const bg = resolve(colors, '--ui-color-bg', scheme);
			expect(color).toBeDefined();
			expect(bg).toBeDefined();
			if (color && bg) expect(contrast(color, bg)).toBeGreaterThanOrEqual(3);
		});

		const pairs = textPairs.flatMap(([text, surfaces]) =>
			surfaces.map((surface): [string, string, Paint] => [text, describePaint(surface), surface])
		);

		it.each(pairs)('%s text contrasts 4.5:1 on %s', (text, _, surface) => {
			const color = resolve(colors, text, scheme);
			const background = resolve(colors, surface, scheme);
			expect(color).toBeDefined();
			expect(background).toBeDefined();
			if (color && background) expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
		});
	});
});

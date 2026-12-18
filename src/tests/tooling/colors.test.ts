import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colorTokens, declarationsOf, inlineCss, onlyWhen, styledFiles } from '../fixtures/css.js';

const nonOklchColor =
	/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab)\(|color-mix\(in (?!oklch\b)/gi;

// CSS named colors. `transparent` and `currentColor` are keywords the conventions allow.
const namedColors =
	'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen';
// CSS system colors, which the conventions allow only inside `@media (forced-colors: active)`.
const systemColors =
	'AccentColor AccentColorText ActiveText ButtonBorder ButtonFace ButtonText Canvas CanvasText Field FieldText GrayText Highlight HighlightText LinkText Mark MarkText SelectedItem SelectedItemText VisitedText';

/** Matches any of the space-separated `keywords` as a whole CSS word, not part of a name like `--ui-color-red`. */
const keyword = (keywords: string) =>
	new RegExp(`(?<![\\w.#-])(?:${keywords.replaceAll(' ', '|')})(?![\\w-])`, 'gi');
const namedColor = keyword(namedColors);
const systemColor = keyword(systemColors);

/** The CSS in a file: all of a `.css` file, or a `.svelte` file's `<style>` blocks and `--custom-property="…"` attributes, leaving script and text, where color names are just words. */
function cssOf(file: string, source: string): { stylesheets: string[]; attributes: string[] } {
	if (file.endsWith('.css')) return { stylesheets: [source], attributes: [] };
	return {
		stylesheets: [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]),
		attributes: [...source.matchAll(/\s--[\w-]+="([^"]*)"/g)].map((match) => match[1])
	};
}

/**
 * The text of a file that can hold a CSS color: all of a `.css` file, or a `.svelte` file without
 * its scripts, plus the inline styles they set. A color in script is data, such as a color
 * picker's `#rrggbb` value, unless it's a style.
 */
function styleText(file: string, source: string): string {
	if (file.endsWith('.css')) return source;
	return `${source.replace(/<script[^>]*>[\s\S]*?<\/script>/g, '')}\n${inlineCss(source)}`;
}

/** System colors in `css` outside a forced-colors query, and in `attributes`, which no query can hold. */
function strayedSystemColors({ stylesheets, attributes }: ReturnType<typeof cssOf>): string[] {
	const values = [
		...stylesheets
			.flatMap(declarationsOf)
			.filter((declaration) => !onlyWhen(declaration, 'forced-colors', 'active'))
			.map(({ value }) => value),
		...attributes
	];
	return values.flatMap((value) => value.match(systemColor) ?? []);
}

const files = styledFiles;

describe('colors', () => {
	it('finds files to check', () => {
		expect(files.length).toBeGreaterThan(0);
	});

	it.each(files)('%s defines colors only in oklch', (file) => {
		const source = readFileSync(file, 'utf8');
		expect(styleText(file, source).match(nonOklchColor)).toBeNull();
		const css = cssOf(file, source);
		expect([...css.stylesheets, ...css.attributes].join('\n').match(namedColor)).toBeNull();
		expect(strayedSystemColors(css)).toEqual([]);
	});

	// A color token without a dark value would look the same in both schemes, unchecked by the dark story pass.
	it('gives every color token a light and a dark value', () => {
		const tokens = colorTokens();
		expect(tokens.length).toBeGreaterThan(0);
		const withoutBoth = tokens.filter(({ light, dark }) => !light || !dark);
		expect(withoutBoth.map(({ property }) => property)).toEqual([]);
	});

	// color-mix(in oklch, …) turns toward a gray's hue, so a gray with hue 0 would tint a mix pink.
	it('gives every gray color token the hue none', () => {
		const values = colorTokens().flatMap(({ property, light, dark }) =>
			[light, dark].map((value) => ({ property, value }))
		);
		const hued = values.filter(({ value }) => /^oklch\(\s*\S+\s+0\s+(?!none\b)/.test(value ?? ''));
		expect(values.length).toBeGreaterThan(0);
		expect(hued).toEqual([]);
	});

	// color-scheme also changes the page's canvas and native controls, which an import mustn't do: the app opts in.
	// The color scheme module sets it only when the app calls it, to apply a person's choice.
	const schemeSetters = globSync('src/lib/**/*.{css,svelte,ts}').filter(
		(file) => !file.replaceAll('\\', '/').startsWith('src/lib/color-scheme/')
	);
	it.each(schemeSetters)('%s never sets color-scheme', (file) => {
		// The index re-exports that module's names, which say colorScheme without setting it.
		const source = readFileSync(file, 'utf8').replace(
			/export \{[^}]*\} from '\.\/color-scheme\/[^']*';/,
			''
		);
		// A stylesheet's comments may name it; components and modules could also set it inline or from script.
		const setters = file.endsWith('.css')
			? declarationsOf(source).filter(({ property }) => property === 'color-scheme')
			: (source.match(/color-scheme|colorScheme/g) ?? []);
		expect(setters).toEqual([]);
	});

	it('flags colors outside oklch in styles, but not in script data', () => {
		const component = `
			<script>const value = '#3366cc'; const args = { style: 'color: #fff' };</script>
			<div style="color: rgb(0 0 0)" style:background="hsl(0 0% 0%)"></div>
			<Picker value="#123" />
			<style>a { color: #abcdef }</style>
		`;

		expect(new Set(styleText('Example.svelte', component).match(nonOklchColor))).toEqual(
			new Set(['rgb(', 'hsl(', '#123', '#abcdef', '#fff'])
		);
	});

	it('flags system colors outside a forced-colors query', () => {
		expect(
			strayedSystemColors({
				stylesheets: [
					`a { color: CanvasText; outline-color: highlight; border-color: var(--ui-highlight) }
					@media (forced-colors: active) { a { background: Highlight; & b { color: GrayText } } }
					a { @media (forced-colors: active) { color: HighlightText } }
					@media (forced-colors: none) { a { color: Canvas } }
					@media not (forced-colors: active) { a { color: GrayText } }
					@media (forced-colors: active), print { a { color: Mark } }`
				],
				attributes: ['Field']
			})
		).toEqual(['CanvasText', 'highlight', 'Canvas', 'GrayText', 'Mark', 'Field']);
	});
});

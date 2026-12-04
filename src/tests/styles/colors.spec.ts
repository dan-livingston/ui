import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const nonOklchColor =
	/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab)\(|color-mix\(in (?!oklch\b)/gi;

// CSS named colors. `transparent` and `currentColor` are keywords the conventions allow.
const namedColors =
	'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen';
const namedColor = new RegExp(
	`(?<![\\w.#-])(?:${namedColors.replaceAll(' ', '|')})(?![\\w-])`,
	'gi'
);

/** The CSS in a file: all of a `.css` file, or a `.svelte` file's `<style>` blocks and `--custom-property="…"` attributes, leaving script and text, where color names are just words. */
function cssOf(file: string, source: string): string {
	if (file.endsWith('.css')) return source;
	return [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|\s--[\w-]+="([^"]*)"/g)]
		.map((match) => match[1] ?? match[2])
		.join('\n');
}

const files = globSync('src/{lib,stories}/**/*.{css,svelte}');

describe('colors', () => {
	it('finds files to check', () => {
		expect(files.length).toBeGreaterThan(0);
	});

	it.each(files)('%s defines colors only in oklch', (file) => {
		const source = readFileSync(file, 'utf8');
		expect(source.match(nonOklchColor)).toBeNull();
		expect(cssOf(file, source).match(namedColor)).toBeNull();
	});
});

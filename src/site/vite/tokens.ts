import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCss } from 'svelte/compiler';
import { virtualModule } from './virtual.ts';

export type TokenKind = 'color' | 'space' | 'radius' | 'other';

export interface Token {
	name: string;
	/** The value as declared. */
	value: string;
	/** For a color token, its two `light-dark()` values. */
	light?: string;
	dark?: string;
}

export interface TokenGroup {
	kind: TokenKind;
	tokens: Token[];
}

const kinds: TokenKind[] = ['color', 'space', 'radius', 'other'];

function kindOf(name: string): TokenKind {
	const category = /^--ui-([a-z]+)-/.exec(name)?.[1];
	return kinds.find((kind) => kind === category) ?? 'other';
}

/** The arguments of a function call's text, split on its top-level commas. */
function splitArguments(text: string): string[] {
	const parts: string[] = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < text.length; i++) {
		if (text[i] === '(') depth++;
		else if (text[i] === ')') depth--;
		else if (text[i] === ',' && depth === 0) {
			parts.push(text.slice(start, i).trim());
			start = i + 1;
		}
	}
	parts.push(text.slice(start).trim());
	return parts;
}

function token(name: string, value: string): Token {
	const lightDark = /^light-dark\((.*)\)$/s.exec(value);
	if (!lightDark) return { name, value };
	const [light, dark] = splitArguments(lightDark[1]);
	return { name, value, light, dark };
}

type CssNode = {
	type: string;
	property?: string;
	value?: string;
	children?: CssNode[];
	block?: CssNode | null;
};

/** Every declaration in `css`, at any depth, as Svelte's CSS parser reads them. */
function declarations(css: string): { property: string; value: string }[] {
	const found: { property: string; value: string }[] = [];
	const visit = (node: CssNode) => {
		if (node.type === 'Declaration') found.push({ property: node.property!, value: node.value! });
		node.children?.forEach(visit);
		if (node.block) visit(node.block);
	};
	visit(parseCss(css));
	return found;
}

/** Every `--ui-*` token declared in `css`, in source order, grouped by kind. */
export function parseTokens(css: string): TokenGroup[] {
	const tokens = declarations(css)
		.filter(({ property }) => property.startsWith('--ui-'))
		.map(({ property, value }) => token(property, value.trim().replace(/\s+/g, ' ')));
	return kinds
		.map((kind) => ({ kind, tokens: tokens.filter((t) => kindOf(t.name) === kind) }))
		.filter((group) => group.tokens.length > 0);
}

const tokensFile = path.join(import.meta.dirname, '../../lib/styles/tokens.css');

/** Serves `virtual:docs/tokens`: the tokens of `src/lib/styles/tokens.css`, grouped by kind. */
export function docsTokens(file = tokensFile) {
	return virtualModule('docs-tokens', {
		id: 'virtual:docs/tokens',
		dependsOn: (changed) => path.resolve(changed) === path.resolve(file),
		load: async () => `export default ${JSON.stringify(parseTokens(await readFile(file, 'utf8')))};`
	});
}

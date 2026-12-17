import { globSync, readFileSync } from 'node:fs';
import { compile, parseCss, type AST } from 'svelte/compiler';
import { parseTokens } from '../../site/vite/tokens.ts';
import { attributeText, walkSvelte } from './svelte-ast.js';

/** Every file in the library, its stories and the docs site that can hold CSS, for repo-wide style checks. */
export const styledFiles = globSync('src/{lib,stories,site,routes,demos}/**/*.{css,svelte}');

/** The CSS a library file ships: all of a `.css` file, or a component's compiled `<style>`. */
export function libraryCss(file: string): string {
	const source = readFileSync(file, 'utf8');
	if (file.endsWith('.css')) return source;
	return compile(source, { filename: file, css: 'external' }).css?.code ?? '';
}

/**
 * The inline styles in a component or story, as one stylesheet: `style="…"` attributes,
 * `style:property` directives, and `style: '…'` strings in script, such as a story's args.
 */
export function inlineCss(source: string): string {
	const declarations: string[] = [];
	walkSvelte(source, (node) => {
		if (node.type === 'Attribute' && node.name === 'style')
			declarations.push(attributeText(node.value));
		if (node.type === 'StyleDirective') {
			declarations.push(`${String(node.name)}: ${attributeText(node.value) || 'initial'}`);
		}
		const key = node.key as { name?: unknown; value?: unknown } | undefined;
		const value = node.value as { type?: unknown; value?: unknown } | undefined;
		if (
			node.type === 'Property' &&
			(key?.name ?? key?.value) === 'style' &&
			value?.type === 'Literal' &&
			typeof value.value === 'string'
		) {
			declarations.push(value.value);
		}
	});
	return `a { ${declarations.join('; ')} }`;
}

export interface CssContext {
	/** The at-rules around a node, outermost first, such as `@media (forced-colors: active)`. */
	atRules: string[];
	/** The selectors of the rule around a node, nested ones resolved against their parent as the browser does. */
	selectors: string[];
}

/** Calls `visit` for every rule and declaration in `css`, nested ones included, with what surrounds it. */
export function walkCss(
	css: string,
	visit: (node: AST.CSS.Rule | AST.CSS.Declaration, context: CssContext) => void
): void {
	function walk(nodes: AST.CSS.Block['children'], context: CssContext) {
		for (const node of nodes) {
			if (node.type === 'Declaration') {
				visit(node, context);
			} else if (node.type === 'Atrule') {
				const atRules = [...context.atRules, `@${node.name} ${node.prelude}`];
				if (node.block) walk(node.block.children, { ...context, atRules });
			} else {
				const own = node.prelude.children.map((selector) =>
					css.slice(selector.start, selector.end).trim()
				);
				const parent = `:is(${context.selectors.join(', ')})`;
				const selectors = context.selectors.length
					? own.map((selector) =>
							selector.includes('&') ? selector.replaceAll('&', parent) : `${parent} ${selector}`
						)
					: own;
				const inner = { ...context, selectors };
				visit(node, inner);
				walk(node.block.children, inner);
			}
		}
	}

	walk(parseCss(css).children, { atRules: [], selectors: [] });
}

export interface CssDeclaration {
	property: string;
	value: string;
	atRules: string[];
}

/** Every declaration in `css`, nested ones included, with the at-rules it sits in. */
export function declarationsOf(css: string): CssDeclaration[] {
	const declarations: CssDeclaration[] = [];
	walkCss(css, (node, { atRules }) => {
		if (node.type === 'Declaration') {
			declarations.push({ property: node.property, value: node.value, atRules });
		}
	});
	return declarations;
}

/**
 * Whether `declaration` applies only under the media feature `feature: value`: inside a query
 * that requires it, not one that negates it (`not`) or offers an alternative to it (`,`, `or`).
 */
export function onlyWhen(declaration: CssDeclaration, feature: string, value: string): boolean {
	const query = new RegExp(`^@media\\b.*\\(\\s*${feature}\\s*:\\s*${value}\\s*\\)`);
	return declaration.atRules.some(
		(atRule) => query.test(atRule) && !/,|\b(?:not|or)\b/.test(atRule)
	);
}

export interface ColorToken {
	property: string;
	/** The `oklch()` values of a `light-dark(oklch(…), oklch(…))` token; absent for any other form. */
	light?: string;
	dark?: string;
}

/**
 * Every `--ui-color-*` token a stylesheet declares, split into its light and dark values: by default
 * the library's tokens, or the overrides of a theme such as the stories' `themes.css`.
 */
export function colorTokens(file = 'src/lib/styles/tokens.css'): ColorToken[] {
	const css = readFileSync(file, 'utf8');
	const colors = parseTokens(css).find((group) => group.kind === 'color')?.tokens ?? [];
	const oklch = (value: string | undefined) => value && /^oklch\([^()]*\)$/.test(value);
	return colors.map(({ name, light, dark }) =>
		oklch(light) && oklch(dark) ? { property: name, light, dark } : { property: name }
	);
}

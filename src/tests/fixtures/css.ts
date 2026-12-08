import { globSync, readFileSync } from 'node:fs';
import { compile, parseCss, type AST } from 'svelte/compiler';

/** Every file in the library and its stories that can hold CSS, for repo-wide style checks. */
export const styledFiles = globSync('src/{lib,stories}/**/*.{css,svelte}');

/** The CSS a library file ships: all of a `.css` file, or a component's compiled `<style>`. */
export function libraryCss(file: string): string {
	const source = readFileSync(file, 'utf8');
	if (file.endsWith('.css')) return source;
	return compile(source, { filename: file, css: 'external' }).css?.code ?? '';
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

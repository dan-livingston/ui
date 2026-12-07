import Specificity from '@bramus/specificity';
import { globSync, readFileSync } from 'node:fs';
import { compile, parseCss, type AST } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';

/** Every selector in `css`, with nested ones resolved against their parent as the browser does. */
function selectorsOf(css: string): string[] {
	const selectors: string[] = [];

	function visit(nodes: AST.CSS.Block['children'], parents: string[]) {
		for (const node of nodes) {
			if (node.type === 'Declaration') continue;
			if (node.type === 'Atrule') {
				if (node.block && !node.name.endsWith('keyframes')) visit(node.block.children, parents);
				continue;
			}
			const own = node.prelude.children.map((selector) =>
				css.slice(selector.start, selector.end).trim()
			);
			const resolved = parents.length
				? own.map((selector) => {
						const parent = `:is(${parents.join(', ')})`;
						return selector.includes('&')
							? selector.replaceAll('&', parent)
							: `${parent} ${selector}`;
					})
				: own;
			selectors.push(...resolved);
			visit(node.block.children, resolved);
		}
	}

	visit(parseCss(css).children, []);
	return selectors;
}

const components = globSync('src/lib/**/*.svelte');
const stylesheets = globSync('src/lib/**/*.css');

const specificOnes = (css: string) =>
	selectorsOf(css).filter((selector) =>
		Specificity.calculate(selector).some((specificity) => specificity.toString() !== '(0,0,0)')
	);

describe('library styles', () => {
	it('finds components and stylesheets to check', () => {
		expect(components.length).toBeGreaterThan(0);
		expect(stylesheets.length).toBeGreaterThan(0);
	});

	it('resolves nested selectors against their parent', () => {
		expect(selectorsOf(':where(a) { color: red; &:where(.b) { color: blue } }')).toEqual([
			':where(a)',
			':is(:where(a)):where(.b)'
		]);
	});

	it('flags a selector with specificity', () => {
		const specificities = selectorsOf(':where(a) { &:hover {} }').flatMap((selector) =>
			Specificity.calculate(selector).map(String)
		);
		expect(specificities).toEqual(['(0,0,0)', '(0,1,0)']);
	});

	it.each(components)('%s styles with zero specificity, so consumer rules win', (file) => {
		const { css } = compile(readFileSync(file, 'utf8'), { filename: file, css: 'external' });

		expect(specificOnes(css?.code ?? '')).toEqual([]);
	});

	it.each(stylesheets)('%s styles with zero specificity, so consumer rules win', (file) => {
		expect(specificOnes(readFileSync(file, 'utf8'))).toEqual([]);
	});

	it('checks selectors inside at-rules such as @layer', () => {
		expect(specificOnes('@layer x { :where(a) {} b {} }')).toEqual(['b']);
	});
});

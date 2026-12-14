import Specificity from '@bramus/specificity';
import { globSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { libraryCss, walkCss } from '../fixtures/css.js';

/** Every selector in `css`, with nested ones resolved against their parent as the browser does. */
function selectorsOf(css: string): string[] {
	const selectors: string[] = [];
	walkCss(css, (node, context) => {
		const inKeyframes = context.atRules.some((atRule) => /^@\S*keyframes\s/.test(atRule));
		if (node.type === 'Rule' && !inKeyframes) selectors.push(...context.selectors);
	});
	return selectors;
}

const components = globSync('src/lib/**/*.svelte');
const stylesheets = globSync('src/lib/**/*.css');

/**
 * A pseudo-element can't go inside `:where()`, so a `::backdrop` or Edge's `::-ms-reveal` is allowed
 * its (0,0,1) on an otherwise zero selector: a consumer's rule for it names their element too, and
 * so outweighs it.
 */
const withoutAllowedPseudo = (selector: string) => selector.replace(/::(backdrop|-ms-reveal)$/, '');

const specificOnes = (css: string) =>
	selectorsOf(css).filter((selector) =>
		Specificity.calculate(withoutAllowedPseudo(selector)).some(
			(specificity) => specificity.toString() !== '(0,0,0)'
		)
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

	it.each([...components, ...stylesheets])(
		'%s styles with zero specificity, so consumer rules win',
		(file) => {
			expect(specificOnes(libraryCss(file))).toEqual([]);
		}
	);

	it('allows ::backdrop and ::-ms-reveal on a zero-specificity selector, and nothing else with them', () => {
		expect(
			specificOnes(
				':where(.dialog)::backdrop {} .dialog::backdrop {} :where(input)::-ms-reveal {} input::-ms-reveal {} :where(a)::before {}'
			)
		).toEqual(['.dialog::backdrop', 'input::-ms-reveal', ':where(a)::before']);
	});

	it('checks selectors inside at-rules such as @layer', () => {
		expect(specificOnes('@layer x { :where(a) {} b {} }')).toEqual(['b']);
	});

	it('leaves out keyframe selectors, which are not element selectors', () => {
		expect(selectorsOf('@keyframes spin { from {} to {} } :where(a) {}')).toEqual([':where(a)']);
	});
});

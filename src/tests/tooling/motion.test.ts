import { globSync, readFileSync } from 'node:fs';
import { parse } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';
import { declarationsOf, libraryCss, onlyWhen } from '../fixtures/css.js';

/** Declarations in `css` that move things for users who asked for reduced motion. */
function unguardedMotion(css: string): string[] {
	return declarationsOf(css)
		.filter(
			(declaration) =>
				((/^(?:transition|animation)(?:-|$)/.test(declaration.property) &&
					declaration.value !== 'none') ||
					(declaration.property === 'scroll-behavior' && declaration.value === 'smooth')) &&
				!onlyWhen(declaration, 'prefers-reduced-motion', 'no-preference')
		)
		.map(({ property, value }) => `${property}: ${value}`);
}

/**
 * Motion a media query can't reach: Svelte's `transition:`, `in:`, `out:` and `animate:`
 * directives, imports of Svelte's motion modules, the Web Animations API and smooth scrolling from script.
 */
function scriptedMotion(file: string, source: string): string[] {
	const found = [
		...source.matchAll(
			/from\s+['"]svelte\/(?:transition|animate|motion)['"]|\.animate\(|behavior:\s*['"]smooth['"]/g
		)
	].map(([match]) => match);
	if (!file.endsWith('.svelte')) return found;

	const visit = (node: unknown): void => {
		if (typeof node !== 'object' || node === null) return;
		if (
			'type' in node &&
			(node.type === 'TransitionDirective' || node.type === 'AnimateDirective')
		) {
			found.push(`${'name' in node ? String(node.name) : ''} (${node.type})`);
		}
		Object.values(node).forEach(visit);
	};
	visit(parse(source, { modern: true }).fragment);
	return found;
}

const files = globSync('src/lib/**/*.{css,svelte}');
const scripts = globSync('src/lib/**/*.{svelte,ts}');

describe('motion', () => {
	it('finds components and stylesheets to check', () => {
		expect(files.length).toBeGreaterThan(0);
	});

	it.each(files)('%s animates only for users who have not asked for reduced motion', (file) => {
		expect(unguardedMotion(libraryCss(file))).toEqual([]);
	});

	it.each(scripts)('%s moves things only with CSS, where a media query can stop it', (file) => {
		expect(scriptedMotion(file, readFileSync(file, 'utf8'))).toEqual([]);
	});

	it('flags motion driven from script and markup', () => {
		expect(
			scriptedMotion(
				'Example.svelte',
				`<script>
					import { fade } from 'svelte/transition';
					import { flip } from "svelte/animate";
					node.animate([], 200);
					node.scrollIntoView({ behavior: 'smooth' });
				</script>
				{#each items as item (item)}<li animate:flip in:fade out:slide transition:grow>{item}</li>{/each}`
			)
		).toEqual([
			"from 'svelte/transition'",
			'from "svelte/animate"',
			'.animate(',
			"behavior: 'smooth'",
			'flip (AnimateDirective)',
			'fade (TransitionDirective)',
			'slide (TransitionDirective)',
			'grow (TransitionDirective)'
		]);
	});

	it('flags transitions, animations and smooth scrolling outside a no-preference query', () => {
		expect(
			unguardedMotion(`
				a { transition: opacity 0.2s; animation-name: spin; scroll-behavior: smooth }
				@media (prefers-reduced-motion: reduce) { a { transition: none; animation: spin 1s } }
				@media (prefers-reduced-motion) { a { transition-duration: 1s } }
				@media not (prefers-reduced-motion: no-preference) { a { transition-delay: 1s } }
				@media (prefers-reduced-motion: no-preference), print { a { animation-delay: 1s } }
			`)
		).toEqual([
			'transition: opacity 0.2s',
			'animation-name: spin',
			'scroll-behavior: smooth',
			'animation: spin 1s',
			'transition-duration: 1s',
			'transition-delay: 1s',
			'animation-delay: 1s'
		]);
	});

	it('accepts motion inside a no-preference query, nested or not, and declarations that stop it', () => {
		expect(
			unguardedMotion(`
				a { transition: none; scroll-behavior: auto }
				@media (prefers-reduced-motion: no-preference) { a { transition: opacity 0.2s } }
				a { & b { @media (prefers-reduced-motion: no-preference) { animation: spin 1s } } }
				@media screen and (prefers-reduced-motion: no-preference) { a { transition: color 1s } }
			`)
		).toEqual([]);
	});
});

import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { componentOfPage } from '../../site/pages.ts';
import { basePath, packageAliases } from '../../site/vite/site.ts';

describe('basePath', () => {
	it('is empty when BASE_PATH is unset or empty, so the dev server serves from /', () => {
		expect(basePath(undefined)).toBe('');
		expect(basePath('')).toBe('');
	});

	it('is BASE_PATH when set', () => {
		expect(basePath('/ui')).toBe('/ui');
	});

	it('rejects a base path SvelteKit would reject', () => {
		expect(() => basePath('ui')).toThrow();
		expect(() => basePath('/ui/')).toThrow();
	});
});

describe('componentOfPage', () => {
	it('names the component a page documents, on any platform', () => {
		expect(componentOfPage('/repo/src/routes/(docs)/components/tabs/+page.md')).toBe('tabs');
		expect(componentOfPage('D:\\repo\\src\\routes\\(docs)\\components\\tabs\\+page.md')).toBe(
			'tabs'
		);
		expect(componentOfPage('/repo/src/routes/(docs)/components/tabs/+page.md?data')).toBe('tabs');
		expect(
			componentOfPage(
				'https://github.com/me/ui/edit/main/src/routes/(docs)/components/tabs/+page.md'
			)
		).toBe('tabs');
	});

	it('is undefined for any other page', () => {
		expect(componentOfPage('/repo/src/routes/(docs)/theming/+page.md')).toBeUndefined();
		expect(
			componentOfPage('/repo/src/routes/(docs)/components/tabs/more/+page.md')
		).toBeUndefined();
	});
});

describe('packageAliases', () => {
	it('maps each export to its source, subpaths ahead of the entry', () => {
		expect(
			packageAliases(
				'@me/ui',
				{ '.': { svelte: './dist/index.js' }, './tokens.css': './dist/styles/tokens.css' },
				'/repo'
			)
		).toEqual([
			{ find: '@me/ui/tokens.css', replacement: path.join('/repo', 'src/lib/styles/tokens.css') },
			{ find: '@me/ui', replacement: path.join('/repo', 'src/lib/index.ts') }
		]);
	});
});

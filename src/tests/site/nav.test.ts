import { describe, expect, it } from 'vitest';
import { buildNav, routeOf } from '../../site/nav.ts';

const page = (title: string, section?: string, order?: unknown) => ({
	metadata: { section, order },
	plugin_data: { page: { title } }
});

describe('routeOf', () => {
	it('turns a page file into its route', () => {
		expect(routeOf('/src/routes/components/tabs/+page.md')).toBe('/components/tabs');
		expect(routeOf('/src/routes/+page.md')).toBe('/');
	});

	it('leaves route groups out of the route, as SvelteKit does', () => {
		expect(routeOf('/src/routes/(docs)/components/tabs/+page.md')).toBe('/components/tabs');
		expect(routeOf('/src/routes/(docs)/+page.md')).toBe('/');
	});
});

describe('buildNav', () => {
	it('lists every page but the landing page, in its section, sections in order', () => {
		const nav = buildNav({
			'/src/routes/+page.md': page('Home'),
			'/src/routes/components/tabs/+page.md': page('Tabs', 'Components'),
			'/src/routes/theming/+page.md': page('Theming', 'Guides'),
			'/src/routes/getting-started/+page.md': page('Getting started', 'Getting started')
		});
		expect(nav).toEqual([
			{
				title: 'Getting started',
				pages: [{ route: '/getting-started', title: 'Getting started' }]
			},
			{ title: 'Guides', pages: [{ route: '/theming', title: 'Theming' }] },
			{ title: 'Components', pages: [{ route: '/components/tabs', title: 'Tabs' }] }
		]);
	});

	it('puts pages with an order first, by order, then the rest alphabetically', () => {
		const [section] = buildNav({
			'/src/routes/c/+page.md': page('Tooltip', 'Components'),
			'/src/routes/a/+page.md': page('Button', 'Components'),
			'/src/routes/b/+page.md': page('Zebra', 'Components', 2),
			'/src/routes/d/+page.md': page('Tabs', 'Components', 1)
		});
		expect(section.pages.map((navPage) => navPage.title)).toEqual([
			'Tabs',
			'Zebra',
			'Button',
			'Tooltip'
		]);
	});

	it('fails for a page with no section, an unknown one, a bad order or no title', () => {
		expect(() => buildNav({ '/src/routes/a/+page.md': page('A') })).toThrow(/needs a section/);
		expect(() => buildNav({ '/src/routes/a/+page.md': page('A', 'Misc') })).toThrow(
			/needs a section/
		);
		expect(() => buildNav({ '/src/routes/a/+page.md': page('A', 'Guides', '1') })).toThrow(/order/);
		expect(() =>
			buildNav({ '/src/routes/a/+page.md': { metadata: { section: 'Guides' } } })
		).toThrow(/no title/);
	});
});

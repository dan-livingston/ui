import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import BreadcrumbFixture from '../fixtures/BreadcrumbFixture.svelte';
import { hasClass, isTag, one, serverElements } from '../fixtures/server-html.js';
import { trail } from '../fixtures/trail.js';

type FixtureProps = ComponentProps<typeof BreadcrumbFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(BreadcrumbFixture, { props }).body);

describe('Breadcrumb on the server', () => {
	it('renders a named nav holding an ordered list of links, the last one current', () => {
		const elements = renderElements();
		const nav = one(elements, isTag('nav'));
		const links = elements.filter(isTag('a'));

		expect(nav.attributes['aria-label']).toBe('Breadcrumb');
		expect(elements.filter(isTag('ol'))).toHaveLength(1);
		expect(elements.filter(isTag('li'))).toHaveLength(4);
		expect(links.map((link) => [link.text.trim(), link.attributes.href])).toEqual(
			trail.map((item) => [item.label, item.href])
		);
		expect(links.map((link) => link.attributes['aria-current'])).toEqual([
			undefined,
			undefined,
			undefined,
			'page'
		]);
	});

	it('renders a hidden slash between links', () => {
		const separators = renderElements().filter(hasClass('separator'));

		expect(separators).toHaveLength(3);
		for (const separator of separators) {
			expect(separator.text.trim()).toBe('/');
			expect(separator.attributes['aria-hidden']).toBe('true');
		}
	});

	it('renders a trail of one page as the current page, with no separator', () => {
		const elements = renderElements({ items: trail.slice(0, 1) });

		expect(one(elements, isTag('a')).attributes['aria-current']).toBe('page');
		expect(elements.filter(hasClass('separator'))).toEqual([]);
	});

	it('renders the item and separator snippets', () => {
		const elements = renderElements({ boldItems: true, dotSeparator: true });

		expect(elements.filter(isTag('strong')).map((s) => s.text)).toEqual(
			trail.map((item) => item.label)
		);
		expect(elements.filter(hasClass('separator')).map((s) => s.text.trim())).toEqual([
			'•',
			'•',
			'•'
		]);
	});

	it('names the nav by its label', () => {
		const nav = one(renderElements({ label: 'You are here' }), isTag('nav'));

		expect(nav.attributes['aria-label']).toBe('You are here');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(isTag('nav'))).toHaveLength(2);
		expect(elements.filter((element) => 'id' in element.attributes)).toEqual([]);
	});

	it('puts other attributes on the nav', () => {
		const nav = one(
			renderElements({ 'aria-labelledby': 'trail', 'data-test': 'crumbs' }),
			isTag('nav')
		);

		expect(nav.attributes).toMatchObject({ 'aria-labelledby': 'trail', 'data-test': 'crumbs' });
	});
});

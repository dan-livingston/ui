import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import NavigationMenuFixture from '../fixtures/NavigationMenuFixture.svelte';
import {
	byId,
	elementIds,
	hasAttribute,
	hasClass,
	isTag,
	one,
	serverElements,
	texts
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof NavigationMenuFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(NavigationMenuFixture, { props }).body);

describe('NavigationMenu on the server', () => {
	it('renders a named nav listing its links and section buttons', () => {
		const elements = renderElements();
		const nav = one(elements, isTag('nav'));

		expect(nav.attributes['aria-label']).toBe('Main');
		expect(texts(elements.filter(hasClass('control')))).toEqual([
			'Home',
			'About',
			'Products',
			'Contact'
		]);
		expect(elements.filter(isTag('a')).map((link) => link.attributes.href)).toEqual([
			'/',
			'/about',
			'/about/team',
			'/about/careers',
			'/products/widgets',
			'/products/gadgets',
			'/contact'
		]);
	});

	it('renders each section’s button collapsed, controlling a list that starts hidden', () => {
		const elements = renderElements();
		const buttons = elements.filter(isTag('button'));

		expect(buttons).toHaveLength(2);
		for (const button of buttons) {
			expect(button.attributes).toMatchObject({ type: 'button', 'aria-expanded': 'false' });
			const list = byId(elements, button.attributes['aria-controls']);
			expect(list.name).toBe('ul');
			expect(list.attributes.popover).toBe('manual');
		}
	});

	it('marks the current page', () => {
		const current = renderElements({ current: '/about/team' }).filter(hasAttribute('aria-current'));

		expect(current.map((link) => [link.text.trim(), link.attributes['aria-current']])).toEqual([
			['Team', 'page']
		]);
	});

	it('marks no page current without current', () => {
		expect(renderElements().filter(hasAttribute('aria-current'))).toEqual([]);
	});

	it('renders the item snippet', () => {
		expect(texts(renderElements({ boldItems: true }).filter(isTag('strong')))).toEqual([
			'Home',
			'About',
			'Overview',
			'Team',
			'Careers',
			'Products',
			'Widgets',
			'Gadgets',
			'Contact'
		]);
	});

	it('gives two instances distinct ids', () => {
		const elements = renderElements({ copies: 2 });
		const ids = elementIds(elements);

		expect(elements.filter(isTag('nav'))).toHaveLength(2);
		expect(ids).toHaveLength(4);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the nav', () => {
		const nav = one(
			renderElements({ 'aria-labelledby': 'site', 'data-test': 'site-nav' }),
			isTag('nav')
		);

		expect(nav.attributes).toMatchObject({ 'aria-labelledby': 'site', 'data-test': 'site-nav' });
	});
});

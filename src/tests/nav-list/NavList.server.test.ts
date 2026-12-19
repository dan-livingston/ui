import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import NavListFixture from '../fixtures/NavListFixture.svelte';
import { mailSections } from '../fixtures/mail-sections.js';
import {
	elementIds,
	hasClass,
	isTag,
	one,
	serverElements,
	texts
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof NavListFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(NavListFixture, { props }).body);

describe('NavList on the server', () => {
	it('renders a list of links per section, each headed list named by its heading', () => {
		const elements = renderElements();
		const lists = elements.filter(isTag('ul'));
		const [heading] = elements.filter(hasClass('heading'));

		expect(lists).toHaveLength(2);
		expect(lists[0].attributes['aria-labelledby']).toBeUndefined();
		expect(heading.text).toBe('Folders');
		expect(lists[1].attributes['aria-labelledby']).toBe(heading.attributes.id);
		expect(
			elements.filter(isTag('a')).map((link) => [link.text.trim(), link.attributes.href])
		).toEqual(mailSections.flatMap(({ links }) => links.map((link) => [link.label, link.href])));
	});

	it('marks the link to the current page', () => {
		const links = renderElements({ current: '/folders/travel' }).filter(isTag('a'));

		expect(links.map((link) => link.attributes['aria-current'])).toEqual([
			undefined,
			undefined,
			undefined,
			'page'
		]);
	});

	it('marks no link without a current page', () => {
		const links = renderElements().filter(isTag('a'));

		expect(links.map((link) => link.attributes['aria-current'])).toEqual([
			undefined,
			undefined,
			undefined,
			undefined
		]);
	});

	it('renders the trailing snippet at the end of each link', () => {
		const elements = renderElements({ counts: true });

		expect(texts(elements.filter(hasClass('trailing')))).toEqual(['12', '3', '40', '7']);
		expect(texts(elements.filter(hasClass('label')))).toEqual([
			'Inbox',
			'Drafts',
			'Receipts',
			'Travel'
		]);
	});

	it('renders no trailing content without the snippet', () => {
		expect(renderElements().filter(hasClass('trailing'))).toEqual([]);
	});

	it('gives two instances distinct heading ids', () => {
		const ids = elementIds(renderElements({ copies: 2 }));

		expect(ids).toHaveLength(2);
		expect(new Set(ids).size).toBe(2);
	});

	it('puts other attributes on its root', () => {
		const root = one(
			renderElements({ 'aria-label': 'Mail', 'data-test': 'folders' }),
			hasClass('nav-list')
		);

		expect(root.attributes).toMatchObject({ 'aria-label': 'Mail', 'data-test': 'folders' });
	});
});

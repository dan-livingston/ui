import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PaginationFixture from '../fixtures/PaginationFixture.svelte';
import {
	ariaLabels,
	has,
	hasAttribute,
	isTag,
	one,
	serverElements,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof PaginationFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(PaginationFixture, { props }).body);

/** The text of each entry in the list of pages, ellipses included. */
const entries = (elements: ServerElement[]) => texts(elements.filter(isTag('li')));

const current = (elements: ServerElement[]) => one(elements, has('aria-current', 'page'));

describe('Pagination on the server', () => {
	it('renders a named nav holding previous, a list of page buttons and next', () => {
		const elements = renderElements();
		const nav = one(elements, isTag('nav'));
		const buttons = elements.filter(isTag('button'));

		expect(nav.attributes['aria-label']).toBe('Pagination');
		expect(elements.filter(isTag('ul'))).toHaveLength(1);
		expect(entries(elements)).toEqual(['1', '2', '3', '4', '5', '…', '20']);
		expect(texts(buttons)).toEqual(['Previous', '1', '2', '3', '4', '5', '20', 'Next']);
		for (const button of buttons) expect(button.attributes.type).toBe('button');
	});

	it('marks the first page current and disables previous by default', () => {
		const elements = renderElements();
		const [previous, ...rest] = elements.filter(isTag('button'));

		expect(current(elements).text.trim()).toBe('1');
		expect(previous.attributes).toHaveProperty('disabled');
		expect(rest.filter(hasAttribute('disabled'))).toEqual([]);
	});

	it('renders the page it is given, between ellipses hidden from assistive technology', () => {
		const elements = renderElements({ page: 10 });
		const ellipses = elements.filter(has('aria-hidden', 'true')).filter(isTag('li'));

		expect(current(elements).text.trim()).toBe('10');
		expect(entries(elements)).toEqual(['1', '…', '9', '10', '11', '…', '20']);
		expect(texts(ellipses)).toEqual(['…', '…']);
		expect(elements.filter(hasAttribute('disabled'))).toEqual([]);
	});

	it('disables next on the last page', () => {
		const buttons = renderElements({ page: 20 }).filter(isTag('button'));

		expect(buttons.at(-1)?.attributes).toHaveProperty('disabled');
		expect(buttons.at(0)?.attributes).not.toHaveProperty('disabled');
	});

	it('renders as many pages as siblingCount and boundaryCount ask for', () => {
		const elements = renderElements({ page: 10, siblingCount: 0, boundaryCount: 2 });

		expect(entries(elements)).toEqual(['1', '2', '…', '10', '…', '19', '20']);
	});

	it('renders every page for a short count', () => {
		expect(entries(renderElements({ count: 3 }))).toEqual(['1', '2', '3']);
	});

	it('names each page through pageLabel', () => {
		const buttons = renderElements({ pageLabels: true }).filter(isTag('button'));

		expect(ariaLabels(buttons)).toEqual([
			undefined,
			'Page 1',
			'Page 2',
			'Page 3',
			'Page 4',
			'Page 5',
			'Page 20',
			undefined
		]);
	});

	it('writes page numbers in its locale’s digits', () => {
		expect(entries(renderElements({ locale: 'ar-EG', page: 12 }))).toEqual([
			'١',
			'…',
			'١١',
			'١٢',
			'١٣',
			'…',
			'٢٠'
		]);
	});

	it('renders links to each page with href, and no buttons', () => {
		const elements = renderElements({ links: true, page: 10 });
		const links = elements.filter(isTag('a'));

		expect(elements.filter(isTag('button'))).toEqual([]);
		expect(
			links.map((link) => [link.text.trim(), link.attributes.href, link.attributes.rel])
		).toEqual([
			['Previous', '#page-9', 'prev'],
			['1', '#page-1', undefined],
			['9', '#page-9', undefined],
			['10', '#page-10', undefined],
			['11', '#page-11', undefined],
			['20', '#page-20', undefined],
			['Next', '#page-11', 'next']
		]);
		expect(current(elements).attributes.href).toBe('#page-10');
	});

	it('renders a disabled link with no href at either end', () => {
		const [previous] = renderElements({ links: true }).filter(isTag('a'));

		expect(previous.text.trim()).toBe('Previous');
		expect(previous.attributes).toMatchObject({
			role: 'link',
			'aria-disabled': 'true'
		});
		expect(previous.attributes).not.toHaveProperty('rel');
		expect(previous.attributes).not.toHaveProperty('href');
	});

	it('names the nav by its label', () => {
		const nav = one(renderElements({ label: 'Results pages' }), isTag('nav'));

		expect(nav.attributes['aria-label']).toBe('Results pages');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(isTag('nav'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the nav', () => {
		const nav = one(
			renderElements({ 'aria-labelledby': 'results', 'data-test': 'pages' }),
			isTag('nav')
		);

		expect(nav.attributes).toMatchObject({ 'aria-labelledby': 'results', 'data-test': 'pages' });
	});
});

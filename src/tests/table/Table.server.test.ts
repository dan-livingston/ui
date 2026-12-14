import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { chemicalElements, elementColumns, namesOf } from '../fixtures/chemical-elements.js';
import TableFixture from '../fixtures/TableFixture.svelte';
import {
	has,
	hasAttribute,
	hasClass,
	isTag,
	one,
	serverElements,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof TableFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(TableFixture, { props: { caption: 'Elements', ...props } }).body);

/** The text of each body row's first cell, in order. */
const firstCells = (elements: ServerElement[]) => {
	const body = elements.filter((element) => isTag('td')(element) || has('scope', 'row')(element));
	return texts(body).filter((_, index) => index % elementColumns.length === 0);
};

describe('Table on the server', () => {
	it('renders a captioned table with a header for each column', () => {
		const elements = renderElements();

		expect(one(elements, isTag('caption')).text).toBe('Elements');
		const headers = elements.filter(has('scope', 'col'));
		expect(headers.map((header) => header.name)).toEqual(['th', 'th', 'th', 'th']);
		expect(texts(headers)).toEqual(elementColumns.map((column) => column.label));
	});

	it('renders no caption without one', () => {
		expect(renderElements({ caption: undefined }).filter(isTag('caption'))).toEqual([]);
	});

	it('renders a row for each item, in order, with every value', () => {
		const elements = renderElements({ rowHeader: undefined });

		expect(elements.filter(isTag('tr'))).toHaveLength(chemicalElements.length + 1);
		expect(texts(elements.filter(isTag('td')))).toEqual(
			chemicalElements.flatMap(({ name, symbol, number, mass }) => [
				name,
				symbol,
				String(number),
				String(mass)
			])
		);
	});

	it('renders the row header column’s cells as row headers', () => {
		const elements = renderElements({ rowHeader: 'name' });

		const rowHeaders = elements.filter(has('scope', 'row'));
		expect(rowHeaders.map((header) => header.name)).toEqual(chemicalElements.map(() => 'th'));
		expect(texts(rowHeaders)).toEqual(namesOf(chemicalElements));
		expect(elements.filter(isTag('td'))).toHaveLength(chemicalElements.length * 3);
	});

	it('aligns an end column’s header and cells to the end, and no other column’s', () => {
		const elements = renderElements({ rowHeader: 'name' });

		const ends = elements.filter(hasClass('end'));
		expect(texts(ends.filter(has('scope', 'col')))).toEqual(['Atomic number', 'Atomic mass']);
		expect(texts(ends.filter(isTag('td')))).toEqual(
			chemicalElements.flatMap(({ number, mass }) => [String(number), String(mass)])
		);
		expect(ends.filter(has('scope', 'row'))).toEqual([]);
	});

	it('renders a button in each sortable column’s header, and no sort marked', () => {
		const elements = renderElements();

		const buttons = elements.filter(isTag('button'));
		expect(texts(buttons)).toEqual(['Element', 'Symbol', 'Atomic number']);
		for (const button of buttons) expect(button.attributes.type).toBe('button');
		expect(elements.filter(hasAttribute('aria-sort'))).toEqual([]);
	});

	it('renders the rows in the order its sort gives, marking the sorted header', () => {
		const elements = renderElements({ sort: { column: 'number', direction: 'descending' } });

		expect(firstCells(elements)).toEqual(['Iron', 'Oxygen', 'Carbon', 'Helium', 'Hydrogen']);
		const sorted = one(elements, hasAttribute('aria-sort'));
		expect([sorted.attributes['aria-sort'], sorted.text.trim()]).toEqual([
			'descending',
			'Atomic number'
		]);
	});

	it('renders the rows in the order a column’s own compare gives', () => {
		const elements = renderElements({
			symbolByLength: true,
			sort: { column: 'symbol', direction: 'ascending' }
		});

		expect(firstCells(elements)).toEqual(['Oxygen', 'Hydrogen', 'Carbon', 'Iron', 'Helium']);
	});

	it('renders a date in ISO 8601 and a missing value as an empty cell', () => {
		const cells = renderElements({ withDiscovery: true }).filter(isTag('td'));

		expect(texts(cells).filter((_, index) => index % 5 === 4)).toEqual([
			'1774-08-01T00:00:00.000Z',
			'1766-01-01T00:00:00.000Z',
			'',
			'',
			'1868-08-18T00:00:00.000Z'
		]);
	});

	it('renders the cell snippet in each cell', () => {
		const elements = renderElements({ boldCells: true });

		expect(texts(elements.filter(isTag('strong'))).slice(0, 4)).toEqual([
			'Oxygen',
			'O',
			'8',
			'15.999'
		]);
	});

	it('renders the empty snippet across every column while there are no rows', () => {
		const cell = one(renderElements({ rows: [], withEmpty: true }), isTag('td'));

		expect([cell.text.trim(), cell.attributes.colspan]).toEqual(['No elements found', '4']);
	});

	it('renders no body rows while there are none and no empty snippet', () => {
		expect(renderElements({ rows: [] }).filter(isTag('tr'))).toHaveLength(1);
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(isTag('table'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the table', () => {
		const table = one(
			renderElements({ 'aria-describedby': 'note', 'data-test': 'elements' }),
			isTag('table')
		);

		expect(table.attributes).toMatchObject({ 'aria-describedby': 'note', 'data-test': 'elements' });
	});
});

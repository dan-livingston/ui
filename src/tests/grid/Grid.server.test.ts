import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { chemicalElements, elementColumns, namesOf } from '../fixtures/chemical-elements.js';
import GridFixture from '../fixtures/GridFixture.svelte';
import {
	has,
	firstCellsOf,
	hasAttribute,
	isTag,
	one,
	serverElements,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof GridFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(GridFixture, { props: { caption: 'Elements', ...props } }).body);

/** The elements Tab stops on before the grid hydrates. */
const tabStops = (elements: ServerElement[]) => elements.filter(has('tabindex', '0'));

describe('Grid on the server', () => {
	it('renders a captioned table with the grid role and a header for each column', () => {
		const elements = renderElements();

		const grid = one(elements, isTag('table'));
		expect(grid.attributes.role).toBe('grid');
		expect(one(elements, isTag('caption')).text).toBe('Elements');
		const headers = elements.filter(has('scope', 'col'));
		expect(texts(headers)).toEqual(elementColumns.map((column) => column.label));
	});

	it('renders no caption without one', () => {
		expect(renderElements({ caption: undefined }).filter(isTag('caption'))).toEqual([]);
	});

	it('renders a row for each item, in order, with every value, each cell out of the tab order', () => {
		const elements = renderElements();

		expect(elements.filter(isTag('tr'))).toHaveLength(chemicalElements.length + 1);
		const cells = elements.filter(isTag('td'));
		expect(texts(cells)).toEqual(
			chemicalElements.flatMap(({ name, symbol, number, mass }) => [
				name,
				symbol,
				String(number),
				String(mass)
			])
		);
		for (const cell of cells) expect(cell.attributes.tabindex).toBe('-1');
	});

	it('renders the row header column’s cells as row headers, out of the tab order', () => {
		const rowHeaders = renderElements({ rowHeader: 'name' }).filter(has('scope', 'row'));

		expect(texts(rowHeaders)).toEqual(namesOf(chemicalElements));
		for (const header of rowHeaders) expect(header.attributes.tabindex).toBe('-1');
	});

	it('puts the one tab stop on the first column header’s sort button', () => {
		const elements = renderElements();

		const [stop] = tabStops(elements);
		expect(tabStops(elements)).toHaveLength(1);
		expect([stop.name, stop.text.trim()]).toEqual(['button', 'Element']);
		expect(elements.filter(isTag('button')).map((button) => button.attributes.type)).toEqual([
			'button',
			'button',
			'button'
		]);
	});

	it('puts the one tab stop on the first column header when it isn’t sortable', () => {
		const elements = renderElements({
			columns: elementColumns.map((column) => ({ ...column, sortable: false }))
		});

		const [stop] = tabStops(elements);
		expect(tabStops(elements)).toHaveLength(1);
		expect([stop.name, stop.attributes.scope, stop.text.trim()]).toEqual(['th', 'col', 'Element']);
	});

	it('renders the rows in the order its sort gives, marking the sorted header', () => {
		const elements = renderElements({ sort: { column: 'number', direction: 'descending' } });

		expect(firstCellsOf(elements, elementColumns.length)).toEqual([
			'Iron',
			'Oxygen',
			'Carbon',
			'Helium',
			'Hydrogen'
		]);
		const sorted = one(elements, hasAttribute('aria-sort'));
		expect([sorted.attributes['aria-sort'], sorted.text.trim()]).toEqual([
			'descending',
			'Atomic number'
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

		expect([cell.text.trim(), cell.attributes.colspan, cell.attributes.tabindex]).toEqual([
			'No elements found',
			'4',
			'-1'
		]);
	});

	it('renders no body rows while there are none and no empty snippet', () => {
		expect(renderElements({ rows: [] }).filter(isTag('tr'))).toHaveLength(1);
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(isTag('table'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the grid', () => {
		const grid = one(
			renderElements({ 'aria-describedby': 'note', 'data-test': 'elements' }),
			isTag('table')
		);

		expect(grid.attributes).toMatchObject({ 'aria-describedby': 'note', 'data-test': 'elements' });
	});
});

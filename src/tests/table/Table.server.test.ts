import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { chemicalElements, elementColumns, namesOf } from '../fixtures/chemical-elements.js';
import TableFixture from '../fixtures/TableFixture.svelte';
import {
	ariaLabels,
	elementIds,
	firstCellsOf,
	has,
	hasAttribute,
	hasClass,
	isTag,
	one,
	serverElements,
	texts
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof TableFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(TableFixture, { props: { caption: 'Elements', ...props } }).body);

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

	it('renders the rows in the order a column’s own compare gives', () => {
		const elements = renderElements({
			symbolByLength: true,
			sort: { column: 'symbol', direction: 'ascending' }
		});

		expect(firstCellsOf(elements, elementColumns.length)).toEqual([
			'Oxygen',
			'Hydrogen',
			'Carbon',
			'Iron',
			'Helium'
		]);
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

	it('renders the header snippet in each column’s header, inside a sortable one’s button', () => {
		const elements = renderElements({ withHeader: true });

		expect(texts(elements.filter(isTag('em')))).toEqual(
			elementColumns.map((column) => column.label)
		);
		expect(texts(elements.filter(isTag('button')))).toEqual(['Element', 'Symbol', 'Atomic number']);
	});

	it('renders a named checkbox before each row’s cells, checked for a selected row', () => {
		const elements = renderElements({ selectable: true, selection: ['H', 'Fe'] });

		const checkboxes = elements.filter(has('type', 'checkbox')).slice(1);
		expect(ariaLabels(checkboxes)).toEqual(
			namesOf(chemicalElements).map((name) => `Select ${name}`)
		);
		expect(checkboxes.map((box) => 'checked' in box.attributes)).toEqual([
			false,
			true,
			true,
			false,
			false
		]);
		const firstCells = elements.filter(hasClass('cell')).filter((_, index) => index % 5 === 0);
		expect(firstCells.filter(hasClass('select'))).toHaveLength(chemicalElements.length);
	});

	it('renders a named checkbox in the selection column’s header, drawn mixed while some rows are selected', () => {
		const elements = renderElements({ selectable: true, selection: ['H'] });

		const header = elements.filter(has('scope', 'col'))[0];
		expect(header.attributes.class).toContain('select');
		const [selectAll] = elements.filter(has('type', 'checkbox'));
		expect(selectAll.attributes['aria-label']).toBe('Select all');
		expect('checked' in selectAll.attributes).toBe(false);
		expect(elements.filter(hasClass('mixed'))).toHaveLength(1);
	});

	it('renders the selection column’s header checked while every row is selected', () => {
		const elements = renderElements({
			selectable: true,
			selection: chemicalElements.map((row) => row.symbol)
		});

		const [selectAll] = elements.filter(has('type', 'checkbox'));
		expect('checked' in selectAll.attributes).toBe(true);
		expect(elements.filter(hasClass('mixed'))).toEqual([]);
	});

	it('renders the selection column’s header checkbox disabled while there are no rows', () => {
		const elements = renderElements({ selectable: true, rows: [], withEmpty: true });

		const selectAll = one(elements, has('type', 'checkbox'));
		expect('disabled' in selectAll.attributes).toBe(true);
		expect(one(elements, isTag('td')).attributes.colspan).toBe('5');
	});

	it('renders no selection column without selectRowLabel', () => {
		const elements = renderElements({ selectionKey: 'symbol', selectAllLabel: 'Select all' });

		expect(elements.filter(has('type', 'checkbox'))).toEqual([]);
		expect(elements.filter(hasClass('select'))).toEqual([]);
	});

	it('renders no selection column without selectionKey, though both labels are given', () => {
		const elements = renderElements({ selectable: true, withoutSelectionKey: true });

		expect(elements.filter(has('type', 'checkbox'))).toEqual([]);
		expect(elements.filter(hasClass('select'))).toEqual([]);
	});

	it('renders the selection column’s header as an empty cell without selectAllLabel', () => {
		const elements = renderElements({ selectable: true, withoutSelectAll: true });

		const [header] = elements.filter(hasClass('header'));
		expect([header.name, header.text.trim()]).toEqual(['td', '']);
		expect(ariaLabels(elements.filter(has('type', 'checkbox')))).toEqual(
			namesOf(chemicalElements).map((name) => `Select ${name}`)
		);
	});

	it('gives each caption an id, distinct across two instances', () => {
		const elements = renderElements({ copies: 2 });

		const captions = elements.filter(isTag('caption'));
		expect(captions).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids).toEqual(captions.map(({ attributes }) => attributes.id));
		expect(new Set(ids).size).toBe(2);
	});

	it('wraps the table in a scroller that takes class and style', () => {
		const elements = renderElements({ class: 'wide', style: 'width: 40rem' });

		const [root, table] = elements;
		expect(root.name).toBe('div');
		expect(root.attributes.class).toContain('wide');
		expect(root.attributes.style).toBe('width: 40rem');
		expect(table.name).toBe('table');
		expect(table.attributes).not.toHaveProperty('style');
		expect(table.attributes.class).not.toContain('wide');
	});

	it('puts other attributes on the table', () => {
		const table = one(
			renderElements({ 'aria-describedby': 'note', 'data-test': 'elements' }),
			isTag('table')
		);

		expect(table.attributes).toMatchObject({ 'aria-describedby': 'note', 'data-test': 'elements' });
	});
});

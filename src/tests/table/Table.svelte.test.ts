import { createRawSnippet, flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Table, type TableColumn, type TableSort } from '#lib';
import { background, expectAccentFocusRing, overrideAccent } from '../fixtures/accent.js';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import {
	chemicalElements,
	elementColumns,
	namesOf,
	sortedBy,
	type ChemicalElement
} from '../fixtures/chemical-elements.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { hoverOutside } from '../fixtures/hover.js';
import { bodyRowsOf, cellsOf, firstColumnOf, textsOf } from '../fixtures/element-texts.js';
import { drawnArrows, labelTextRect, rect, textRect } from '../fixtures/rect.js';
import { expectForcedFocusRing, forceColors, systemColors } from '../fixtures/system-colors.js';
import TableFixture from '../fixtures/TableFixture.svelte';
import { overrideToken } from '../fixtures/tokens.js';
import { resizeViewport } from '../fixtures/viewport.js';
import { frames } from '../fixtures/wait.js';

type FixtureProps = ComponentProps<typeof TableFixture>;

async function setup(props: Partial<FixtureProps> = {}) {
	const onsortchange = vi.fn();
	const result = await render(TableFixture, {
		caption: 'Elements',
		rowHeader: 'name',
		onsortchange,
		...props
	});
	const table = page.getByRole('table');
	const header = (name: string) => table.getByRole('columnheader', { name, exact: true });
	const sortButton = (name: string) => header(name).getByRole('button');
	const bodyRows = () => bodyRowsOf(table);
	/** The text of each body row's cells, in order. */
	const shownRows = () => bodyRows().map((row) => textsOf(cellsOf(row)));
	/** The element names down the first column, in the order shown. */
	const shownNames = () => firstColumnOf(table);
	return { ...result, onsortchange, table, header, sortButton, bodyRows, shownRows, shownNames };
}

describe('Table', () => {
	it('is a table named by its caption, shown above it', async () => {
		const { table } = await setup();

		await expect.element(table).toHaveAccessibleName('Elements');
		const caption = table.getByText('Elements').element();
		expect(caption.localName).toBe('caption');
		expect(rect(caption).bottom).toBeLessThanOrEqual(
			rect(table.getByRole('row').first().element()).top
		);
	});

	it('renders no caption without one, and takes its name from aria-label', async () => {
		const { table } = await setup({ caption: undefined, 'aria-label': 'Elements list' });

		await expect.element(table).toHaveAccessibleName('Elements list');
		expect(table.element().querySelector('caption')).toBeNull();
	});

	it('takes its name from a consumer aria-labelledby', async () => {
		addToBody('<h2 id="heading">The light elements</h2>');
		const { table } = await setup({ caption: undefined, 'aria-labelledby': 'heading' });

		await expect.element(table).toHaveAccessibleName('The light elements');
	});

	it('heads each column with its label, in order', async () => {
		const { table } = await setup();

		const headers = table.getByRole('columnheader').all();
		expect(textsOf(table.getByRole('columnheader').elements())).toEqual(
			elementColumns.map((column) => column.label)
		);
		for (const header of headers) {
			expect(header.element().localName).toBe('th');
			await expect.element(header).toHaveAttribute('scope', 'col');
		}
	});

	it('shows a row for each item, in the order given, with a cell for each column', async () => {
		const { shownRows } = await setup();

		expect(shownRows()).toEqual(
			chemicalElements.map(({ name, symbol, number, mass }) => [
				name,
				symbol,
				String(number),
				String(mass)
			])
		);
	});

	it('heads each row with its cell in the row header column', async () => {
		const { table, bodyRows } = await setup();

		const rowHeaders = table.getByRole('rowheader').all();
		expect(textsOf(table.getByRole('rowheader').elements())).toEqual(namesOf(chemicalElements));
		for (const header of rowHeaders) {
			await expect.element(header).toHaveAttribute('scope', 'row');
		}
		await expect.element(bodyRows()[0].getByRole('cell', { name: 'O', exact: true })).toBeVisible();
		await expect.element(table.getByRole('cell', { name: 'Hydrogen' })).not.toBeInTheDocument();
	});

	it('heads no rows without a row header column', async () => {
		const { table } = await setup({ rowHeader: undefined });

		expect(table.getByRole('rowheader').all()).toEqual([]);
		await expect.element(table.getByRole('cell', { name: 'Hydrogen' })).toBeVisible();
	});

	it('makes a sortable column’s header a button named by its label, and no other', async () => {
		const { table, header, sortButton } = await setup();

		for (const name of ['Element', 'Symbol', 'Atomic number']) {
			await expect.element(sortButton(name)).toHaveAccessibleName(name);
			await expect.element(sortButton(name)).toHaveAttribute('type', 'button');
		}
		expect(header('Atomic mass').getByRole('button').all()).toEqual([]);
		expect(table.getByRole('button').all()).toHaveLength(3);
	});

	it('marks no column sorted, and keeps the given order, until a header is pressed', async () => {
		const { table, shownNames } = await setup();

		expect(table.element().querySelectorAll('[aria-sort]')).toHaveLength(0);
		expect(shownNames()).toEqual(namesOf(chemicalElements));
	});

	it('sorts ascending by a column when its header is pressed, marking only that header', async () => {
		const { table, header, sortButton, shownNames, onsortchange } = await setup();

		await sortButton('Element').click();

		expect(shownNames()).toEqual(['Carbon', 'Helium', 'Hydrogen', 'Iron', 'Oxygen']);
		await expect.element(header('Element')).toHaveAttribute('aria-sort', 'ascending');
		expect(table.element().querySelectorAll('[aria-sort]')).toHaveLength(1);
		expect(onsortchange).toHaveBeenCalledExactlyOnceWith(sortedBy('name', 'ascending'));
	});

	it('turns a sorted column descending when its header is pressed again, and back', async () => {
		const { header, sortButton, shownNames, onsortchange } = await setup();

		await sortButton('Element').click();
		await sortButton('Element').click();

		expect(shownNames()).toEqual(['Oxygen', 'Iron', 'Hydrogen', 'Helium', 'Carbon']);
		await expect.element(header('Element')).toHaveAttribute('aria-sort', 'descending');
		expect(onsortchange.mock.calls).toEqual([
			[sortedBy('name', 'ascending')],
			[sortedBy('name', 'descending')]
		]);

		await sortButton('Element').click();

		expect(shownNames()).toEqual(['Carbon', 'Helium', 'Hydrogen', 'Iron', 'Oxygen']);
		await expect.element(header('Element')).toHaveAttribute('aria-sort', 'ascending');
		expect(onsortchange.mock.calls).toEqual([
			[sortedBy('name', 'ascending')],
			[sortedBy('name', 'descending')],
			[sortedBy('name', 'ascending')]
		]);
	});

	it('moves the sort to another column, ascending, when its header is pressed', async () => {
		const { table, header, sortButton, shownNames } = await setup();

		await sortButton('Element').click();
		await sortButton('Element').click();
		await sortButton('Atomic number').click();

		expect(shownNames()).toEqual(['Hydrogen', 'Helium', 'Carbon', 'Oxygen', 'Iron']);
		await expect.element(header('Atomic number')).toHaveAttribute('aria-sort', 'ascending');
		await expect.element(header('Element')).not.toHaveAttribute('aria-sort');
		expect(table.element().querySelectorAll('[aria-sort]')).toHaveLength(1);
	});

	it('keeps the sorted column’s header focused as the rows reorder', async () => {
		const { sortButton } = await setup();

		await focusByTab(sortButton('Element'));
		await userEvent.keyboard('{Enter}');

		await expect.element(sortButton('Element')).toHaveFocus();
	});

	it('sorts from the keyboard with Enter and Space', async () => {
		const { header, sortButton, shownNames } = await setup();

		await focusByTab(sortButton('Element'));
		await userEvent.keyboard('{Enter}');

		await expect.element(header('Element')).toHaveAttribute('aria-sort', 'ascending');

		await userEvent.keyboard(' ');

		await expect.element(header('Element')).toHaveAttribute('aria-sort', 'descending');
		expect(shownNames()).toEqual(['Oxygen', 'Iron', 'Hydrogen', 'Helium', 'Carbon']);
	});

	it('moves through the sort buttons with Tab, skipping the cells', async () => {
		const { sortButton } = await setup();
		const after = addToBody('<button type="button">After</button>');

		await focusByTab(sortButton('Element'));
		await userEvent.tab();
		await expect.element(sortButton('Symbol')).toHaveFocus();
		await userEvent.tab();
		await expect.element(sortButton('Atomic number')).toHaveFocus();
		await userEvent.tab();
		expect(document.activeElement).toBe(after);
	});

	it('starts sorted by the sort it’s given, without calling onsortchange', async () => {
		const { header, shownNames, onsortchange } = await setup({
			sort: sortedBy('number', 'descending')
		});

		expect(shownNames()).toEqual(['Iron', 'Oxygen', 'Carbon', 'Helium', 'Hydrogen']);
		await expect.element(header('Atomic number')).toHaveAttribute('aria-sort', 'descending');
		expect(onsortchange).not.toHaveBeenCalled();
	});

	it('ignores a sort on a column that isn’t sortable', async () => {
		const { table, shownNames } = await setup({ sort: sortedBy('mass', 'descending') });

		expect(shownNames()).toEqual(namesOf(chemicalElements));
		expect(table.element().querySelectorAll('[aria-sort]')).toHaveLength(0);
	});

	it('follows a new sort from the parent', async () => {
		const { header, shownNames, rerender } = await setup();

		await rerender({ sort: sortedBy('symbol', 'ascending') });

		expect(shownNames()).toEqual(['Carbon', 'Iron', 'Hydrogen', 'Helium', 'Oxygen']);
		await expect.element(header('Symbol')).toHaveAttribute('aria-sort', 'ascending');
	});

	it('writes the sort to a bound sort', async () => {
		let sort: TableSort | undefined;
		await render(Table<ChemicalElement>, {
			rows: chemicalElements,
			columns: elementColumns,
			caption: 'Elements',
			get sort() {
				return sort;
			},
			set sort(next) {
				sort = next;
			}
		});

		await page.getByRole('button', { name: 'Symbol' }).click();

		expect(sort).toEqual(sortedBy('symbol', 'ascending'));
	});

	it('keeps its sort as new rows arrive from the parent', async () => {
		// A parent passes its props as reactive state and changes only the rows. The test renderer's
		// rerender replaces every prop at once, which would also pass the unbound sort again.
		const props = $state({ rows: chemicalElements, columns: elementColumns, caption: 'Elements' });
		const app = mount(Table<ChemicalElement>, { target: document.body, props });
		onTestFinished(() => unmount(app));
		const table = page.getByRole('table');
		await table.getByRole('button', { name: 'Element' }).click();

		props.rows = [...chemicalElements, { name: 'Neon', symbol: 'Ne', number: 10, mass: 20.18 }];
		flushSync();

		expect(firstColumnOf(table)).toEqual([
			'Carbon',
			'Helium',
			'Hydrogen',
			'Iron',
			'Neon',
			'Oxygen'
		]);
	});

	it('keeps each row’s own elements as the rows reorder', async () => {
		const { table, sortButton } = await setup();
		const iron = table.getByRole('row', { name: /^Iron/ }).element();

		await sortButton('Element').click();

		expect(table.getByRole('row', { name: /^Iron/ }).element()).toBe(iron);
	});

	it('sorts a column by its own compare', async () => {
		const { sortButton, shownNames } = await setup({ symbolByLength: true });

		await sortButton('Symbol').click();

		expect(shownNames()).toEqual(['Oxygen', 'Hydrogen', 'Carbon', 'Iron', 'Helium']);
	});

	it('renders each cell through the cell snippet', async () => {
		const { table, bodyRows } = await setup({ boldCells: true });

		const cells = cellsOf(bodyRows()[0]);
		expect(cells.map((cell) => cell.querySelector('strong')?.textContent)).toEqual([
			'Oxygen',
			'O',
			'8',
			'15.999'
		]);
		await expect.element(table.getByRole('rowheader', { name: 'Oxygen' })).toBeVisible();
	});

	it('shows the empty snippet across every column while there are no rows', async () => {
		const { table, bodyRows } = await setup({ rows: [], withEmpty: true });

		const rows = bodyRows();
		expect(rows).toHaveLength(1);
		const cell = rows[0].getByRole('cell');
		await expect.element(cell).toHaveTextContent('No elements found');
		await expect.element(cell).toHaveAttribute('colspan', '4');
		expect(rect(cell.element()).width).toBeCloseTo(rect(table.element()).width, 0);
	});

	it('centers the empty snippet in the muted color', async () => {
		overrideToken('--ui-color-fg-muted', 'oklch(60% 0.1 200)');
		const { bodyRows } = await setup({ rows: [], withEmpty: true });

		const cell = bodyRows()[0].getByRole('cell').element();
		const text = textRect(cell);
		expect(text.left - rect(cell).left).toBeCloseTo(rect(cell).right - text.right, 0);
		expect(text.left - rect(cell).left).toBeGreaterThan(12);
		expect(getComputedStyle(cell).color).toBe('oklch(0.6 0.1 200)');
	});

	it('shows no body rows while there are none and no empty snippet', async () => {
		const { bodyRows } = await setup({ rows: [] });

		expect(bodyRows()).toEqual([]);
	});

	it('hides the empty snippet once rows arrive', async () => {
		const { table, shownNames, rerender } = await setup({ rows: [], withEmpty: true });

		await rerender({ rows: chemicalElements });

		expect(shownNames()).toEqual(namesOf(chemicalElements));
		await expect.element(table.getByText('No elements found')).not.toBeInTheDocument();
	});

	it('shows a sortable header’s direction with an arrow hidden from assistive technology', async () => {
		const { sortButton } = await setup();
		const arrows = () => drawnArrows(sortButton('Element').element());
		const icon = sortButton('Element').element().querySelector('svg');
		expect(icon?.getAttribute('aria-hidden')).toBe('true');

		expect(arrows()).toEqual(['up', 'down']);
		await sortButton('Element').click();
		expect(arrows()).toEqual(['up']);
		await sortButton('Element').click();
		expect(arrows()).toEqual(['down']);
	});

	it('draws an unsorted column’s arrows muted and the sorted one’s in the text color', async () => {
		overrideToken('--ui-color-fg', 'oklch(30% 0.1 30)');
		overrideToken('--ui-color-fg-muted', 'oklch(60% 0.1 200)');
		const { sortButton } = await setup({ sort: sortedBy('name', 'ascending') });
		await hoverOutside();
		const iconColor = (name: string) =>
			getComputedStyle(sortButton(name).element().querySelector('svg')!).color;

		expect(iconColor('Symbol')).toBe('oklch(0.6 0.1 200)');
		expect(iconColor('Element')).toBe('oklch(0.3 0.1 30)');
	});

	it('puts the arrow after the header’s label', async () => {
		const { sortButton } = await setup();

		const button = sortButton('Element').element();
		const label = labelTextRect(button);
		const icon = rect(button.querySelector('svg')!);
		expect(icon.left).toBeGreaterThanOrEqual(label.right);
	});

	it('lines up start columns at the start and end columns at the end', async () => {
		const { table, header } = await setup();

		const hydrogen = table.getByRole('rowheader', { name: 'Hydrogen' }).element();
		const number = table.getByRole('cell', { name: '1', exact: true }).element();
		expect(textRect(hydrogen).left - rect(hydrogen).left).toBeCloseTo(12, 0);
		expect(rect(number).right - textRect(number).right).toBeCloseTo(12, 0);
		const numberHeader = header('Atomic number').element();
		expect(rect(numberHeader).right - rect(numberHeader.querySelector('svg')!).right).toBeCloseTo(
			12,
			0
		);
		const elementHeader = header('Element').element();
		expect(
			labelTextRect(elementHeader.querySelector('button')!).left - rect(elementHeader).left
		).toBeCloseTo(12, 0);
		expect(getComputedStyle(number).fontVariantNumeric).toBe('tabular-nums');
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { table, header, sortButton } = await setup({ style: 'width: 40rem' });
		const caption = table.getByText('Elements').element();
		expect(textRect(caption).right).toBeCloseTo(rect(table.element()).right, 0);

		const columns = ['Element', 'Symbol', 'Atomic number', 'Atomic mass'].map((name) =>
			rect(header(name).element())
		);
		for (const [index, column] of columns.slice(1).entries()) {
			expect(column.right).toBeLessThanOrEqual(columns[index].left + 1);
		}
		const button = sortButton('Element').element();
		expect(rect(button.querySelector('svg')!).right).toBeLessThanOrEqual(
			labelTextRect(button).left
		);
		const hydrogen = table.getByRole('rowheader', { name: 'Hydrogen' }).element();
		expect(rect(hydrogen).right - textRect(hydrogen).right).toBeCloseTo(12, 0);
		const number = table.getByRole('cell', { name: '1', exact: true }).element();
		expect(textRect(number).left - rect(number).left).toBeCloseTo(12, 0);
	});

	it('lines up cells at the top of their row and headers at the bottom of theirs', async () => {
		const { table, header } = await setup({
			rows: [
				{ name: 'A made-up element whose name runs long', symbol: 'Mu', number: 200, mass: 500 }
			],
			style: 'width: 16rem'
		});

		const long = table.getByRole('rowheader').element();
		const short = table.getByRole('cell', { name: 'Mu' }).element();
		expect(textRect(long).height).toBeGreaterThan(textRect(short).height * 1.5);
		expect(textRect(short).top).toBeCloseTo(textRect(long).top, 0);
		const wrapped = labelTextRect(header('Atomic number').getByRole('button').element());
		const single = labelTextRect(header('Symbol').getByRole('button').element());
		expect(wrapped.height).toBeGreaterThan(single.height * 1.5);
		expect(single.bottom).toBeCloseTo(wrapped.bottom, 0);
	});

	it('takes a click anywhere in a sortable header cell, even beside a taller header', async () => {
		const { header, sortButton, onsortchange } = await setup({ style: 'width: 16rem' });

		const cell = header('Symbol').element();
		const label = labelTextRect(sortButton('Symbol').element());
		expect(label.top - rect(cell).top).toBeGreaterThan(20);
		const corners = [
			[rect(cell).left + 2, rect(cell).top + 2],
			[rect(cell).right - 2, rect(cell).top + 2],
			[rect(cell).left + 2, rect(cell).bottom - 3]
		];
		for (const [x, y] of corners) {
			expect(sortButton('Symbol').element().contains(document.elementFromPoint(x, y))).toBe(true);
		}

		// The cell's top corner, above the label, which a button sized to its label alone would miss.
		await header('Symbol').click({ position: { x: 2, y: 2 } });

		expect(onsortchange).toHaveBeenCalledExactlyOnceWith(sortedBy('symbol', 'ascending'));
	});

	it('keeps the hit area of a column that isn’t sortable to itself', async () => {
		const { header, onsortchange } = await setup({ style: 'width: 16rem' });

		await header('Atomic mass').click({ position: { x: 2, y: 2 } });

		expect(onsortchange).not.toHaveBeenCalled();
	});

	it('pads cells by the spacing tokens and rules rows with the border token', async () => {
		overrideToken('--ui-space-2', '5px');
		overrideToken('--ui-space-3', '15px');
		overrideToken('--ui-color-border', 'oklch(60% 0.1 200)');
		const { table, header } = await setup();

		const cell = getComputedStyle(table.getByRole('cell', { name: 'O', exact: true }).element());
		expect([cell.paddingTop, cell.paddingBottom, cell.paddingLeft, cell.paddingRight]).toEqual([
			'5px',
			'5px',
			'15px',
			'15px'
		]);
		expect([cell.borderBottomStyle, cell.borderBottomWidth, cell.borderBottomColor]).toEqual([
			'solid',
			'1px',
			'oklch(0.6 0.1 200)'
		]);
		const headerStyle = getComputedStyle(header('Element').element());
		expect([headerStyle.borderBottomStyle, headerStyle.borderBottomWidth]).toEqual([
			'solid',
			'2px'
		]);
	});

	it('sets headers, row headers and the caption in the heading weight', async () => {
		overrideToken('--ui-font-weight-heading', '800');
		overrideToken('--ui-font-size-heading', '30px');
		const { table, header } = await setup({ style: 'width: 40rem' });
		const caption = table.getByText('Elements').element();
		expect(getComputedStyle(caption).fontSize).toBe('30px');
		expect(textRect(caption).left).toBeCloseTo(rect(table.element()).left, 0);

		expect(getComputedStyle(header('Atomic mass').element()).fontWeight).toBe('800');
		expect(
			getComputedStyle(table.getByRole('rowheader', { name: 'Iron' }).element()).fontWeight
		).toBe('800');
		expect(getComputedStyle(table.getByText('Elements').element()).fontWeight).toBe('800');
		expect(getComputedStyle(table.getByRole('cell', { name: 'Fe' }).element()).fontWeight).toBe(
			'400'
		);
	});

	it('draws a sort button’s label in the accent color while hovered', async () => {
		overrideAccent();
		const { sortButton } = await setup();
		await hoverOutside();
		const color = () => getComputedStyle(sortButton('Symbol').element()).color;
		const resting = color();
		const style = getComputedStyle(sortButton('Symbol').element());
		expect([style.backgroundColor, style.borderTopStyle]).toEqual(['rgba(0, 0, 0, 0)', 'none']);

		await sortButton('Symbol').hover();

		expect(resting).not.toBe('oklch(0.5 0.2 140)');
		expect(color()).toBe('oklch(0.5 0.2 140)');
	});

	it('draws a focus ring in the accent color on the focused sort button', async () => {
		overrideAccent();
		const { sortButton } = await setup();

		await focusByTab(sortButton('Element'));

		expectAccentFocusRing(sortButton('Element').element());
	});

	it('draws an unsorted arrow in the button text color and keeps the arrows, focus ring and rules in forced colors mode', async () => {
		await forceColors();
		const { table, header, sortButton } = await setup({ sort: sortedBy('name', 'descending') });

		await focusByTab(sortButton('Element'));

		const [buttonText] = systemColors('ButtonText');
		const unsorted = sortButton('Symbol').element().querySelector('svg')!;
		expect(getComputedStyle(unsorted).stroke).toBe(buttonText);
		expect(drawnArrows(sortButton('Element').element())).toEqual(['down']);
		expectForcedFocusRing(sortButton('Element').element());
		const cell = getComputedStyle(table.getByRole('cell', { name: 'O', exact: true }).element());
		expect([cell.borderBottomStyle, cell.borderBottomWidth]).toEqual(['solid', '1px']);
		const headerStyle = getComputedStyle(header('Element').element());
		expect([headerStyle.borderBottomStyle, headerStyle.borderBottomWidth]).toEqual([
			'solid',
			'2px'
		]);
	});

	// Safari has no forced colors mode, so WebKit matches the media query but forces no colors.
	it.skipIf(server.browser === 'webkit')(
		'draws labels, the sorted arrow and rules in the forced text colors',
		async () => {
			await forceColors();
			const { table, sortButton } = await setup({ sort: sortedBy('name', 'ascending') });

			const [buttonText, canvasText] = systemColors('ButtonText', 'CanvasText');
			expect(getComputedStyle(sortButton('Symbol').element()).color).toBe(buttonText);
			const sorted = sortButton('Element').element().querySelector('svg')!;
			expect(getComputedStyle(sorted).stroke).toBe(buttonText);
			const cell = getComputedStyle(table.getByRole('cell', { name: 'O', exact: true }).element());
			expect([cell.color, cell.borderBottomColor]).toEqual([canvasText, canvasText]);
		}
	);

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Table<ChemicalElement>, {
			target: wrapper,
			props: { rows: chemicalElements, columns: elementColumns, caption: 'Elements' }
		});

		const table = page.getByRole('table');
		expect(fontOf(table.getByRole('cell', { name: 'O', exact: true }).element())).toEqual(
			fontOf(wrapper)
		);
		expect(fontOf(table.getByRole('button', { name: 'Symbol' }).element())).toEqual(
			fontOf(wrapper)
		);
	});
});

/** Widens the viewport past any of the fixture's tables, so none overflows its scroller. */
const roomForTheTable = () => resizeViewport(1280, 896);

async function setupSelection(props: Partial<FixtureProps> = {}) {
	const onselectionchange = vi.fn();
	const result = await setup({ selectable: true, onselectionchange, ...props });
	const checkbox = (name: string) => result.table.getByRole('checkbox', { name, exact: true });
	const selectAll = checkbox('Select all');
	/** The box drawn under a checkbox's invisible input. */
	const box = (name: string) => checkbox(name).element().nextElementSibling!;
	return { ...result, onselectionchange, checkbox, selectAll, box };
}

describe('Table selection', () => {
	it('puts a checkbox named by selectRowLabel before each row’s cells', async () => {
		const { bodyRows, checkbox } = await setupSelection();

		for (const [index, row] of bodyRows().entries()) {
			const name = chemicalElements[index].name;
			expect(row.element().firstElementChild).toBe(
				checkbox(`Select ${name}`).element().closest('td')
			);
		}
		await expect.element(checkbox('Select Oxygen')).not.toBeChecked();
	});

	it('heads the selection column with a checkbox named by selectAllLabel', async () => {
		const { table, selectAll } = await setupSelection();

		const first = table.getByRole('columnheader').first().element();
		expect(first.contains(selectAll.element())).toBe(true);
		await expect.element(selectAll).not.toBeChecked();
	});

	it('checks the rows its selection holds, whatever their order, without calling onselectionchange', async () => {
		const { checkbox, selectAll, onselectionchange } = await setupSelection({
			selection: ['Fe', 'H'],
			sort: sortedBy('name', 'ascending')
		});

		await expect.element(checkbox('Select Hydrogen')).toBeChecked();
		await expect.element(checkbox('Select Iron')).toBeChecked();
		await expect.element(checkbox('Select Oxygen')).not.toBeChecked();
		await expect.element(selectAll).toBePartiallyChecked();
		expect(onselectionchange).not.toHaveBeenCalled();
	});

	it('selects a row when its checkbox is checked, and clears it when unchecked', async () => {
		const { checkbox, onselectionchange } = await setupSelection({ selection: ['O'] });

		await checkbox('Select Iron').click();

		await expect.element(checkbox('Select Iron')).toBeChecked();
		await checkbox('Select Oxygen').click();

		await expect.element(checkbox('Select Oxygen')).not.toBeChecked();
		expect(onselectionchange.mock.calls).toEqual([[['O', 'Fe']], [['Fe']]]);
	});

	it('takes a click anywhere in a row’s selection cell', async () => {
		const { checkbox, onselectionchange } = await setupSelection({ style: 'width: 16rem' });
		const cell = checkbox('Select Oxygen').element().closest('td')!;
		const box = rect(checkbox('Select Oxygen').element().nextElementSibling!);
		expect(rect(cell).bottom - box.bottom).toBeGreaterThan(4);

		await userEvent.click(cell, { position: { x: 2, y: rect(cell).height - 2 } });

		expect(onselectionchange).toHaveBeenCalledExactlyOnceWith(['O']);
	});

	it('selects every row from the header, keeping values selected outside the table', async () => {
		const { checkbox, selectAll, onselectionchange } = await setupSelection({
			selection: ['Ne', 'H']
		});

		await selectAll.click();

		await expect.element(selectAll).toBeChecked();
		for (const { name } of chemicalElements) {
			await expect.element(checkbox(`Select ${name}`)).toBeChecked();
		}
		expect(onselectionchange).toHaveBeenCalledExactlyOnceWith(['Ne', 'O', 'H', 'Fe', 'C', 'He']);
	});

	it('clears every row from the header once all are selected, keeping values selected outside the table', async () => {
		const { checkbox, selectAll, onselectionchange } = await setupSelection({
			selection: ['O', 'Ne', 'H', 'Fe', 'C', 'He']
		});
		await expect.element(selectAll).toBeChecked();

		await selectAll.click();

		await expect.element(selectAll).not.toBeChecked();
		await expect.element(checkbox('Select Helium')).not.toBeChecked();
		expect(onselectionchange).toHaveBeenCalledExactlyOnceWith(['Ne']);
	});

	it('shows the header mixed while only some rows are selected, and checked once all are', async () => {
		const { checkbox, selectAll } = await setupSelection();

		await checkbox('Select Carbon').click();

		await expect.element(selectAll).toBePartiallyChecked();
		for (const name of ['Oxygen', 'Hydrogen', 'Iron', 'Helium']) {
			await checkbox(`Select ${name}`).click();
		}
		await expect.element(selectAll).toBeChecked();
		await expect.element(selectAll).not.toBePartiallyChecked();
	});

	it('disables the header checkbox while there are no rows, and spans the selection column with the empty snippet', async () => {
		overrideToken('--ui-opacity-disabled', '0.3');
		const { selectAll, box, bodyRows } = await setupSelection({ rows: [], withEmpty: true });

		await expect.element(selectAll).toBeDisabled();
		expect(getComputedStyle(box('Select all')).opacity).toBe('0.3');
		await expect.element(bodyRows()[0].getByRole('cell')).toHaveAttribute('colspan', '5');
	});

	it('toggles a checkbox with Space, and reaches each with Tab after the sort buttons in its row', async () => {
		await roomForTheTable();
		const { checkbox, selectAll, sortButton, onselectionchange } = await setupSelection();

		await focusByTab(selectAll);
		await userEvent.tab();
		await expect.element(sortButton('Element')).toHaveFocus();
		await userEvent.tab();
		await userEvent.tab();
		await userEvent.tab();
		await expect.element(checkbox('Select Oxygen')).toHaveFocus();
		await userEvent.keyboard(' ');

		expect(onselectionchange).toHaveBeenCalledExactlyOnceWith(['O']);
	});

	it('follows a new selection from the parent', async () => {
		const { checkbox, rerender } = await setupSelection({ selection: ['O'] });

		await rerender({ selection: ['C'] });

		await expect.element(checkbox('Select Oxygen')).not.toBeChecked();
		await expect.element(checkbox('Select Carbon')).toBeChecked();
	});

	it('writes the selection to a bound selection', async () => {
		let selection: string[] = ['Ne'];
		await render(Table<ChemicalElement>, {
			rows: chemicalElements,
			columns: elementColumns,
			caption: 'Elements',
			selectionKey: 'symbol',
			selectRowLabel: (row: ChemicalElement) => row.name,
			get selection() {
				return selection;
			},
			set selection(next) {
				selection = next;
			}
		});

		await page.getByRole('checkbox', { name: 'Helium' }).click();

		expect(selection).toEqual(['Ne', 'He']);
	});

	it('renders no selection column without selectRowLabel', async () => {
		const { table } = await setup({ selectionKey: 'symbol', selectAllLabel: 'Select all' });

		expect(table.getByRole('checkbox').elements()).toEqual([]);
		expect(textsOf(table.getByRole('columnheader').elements())).toEqual(
			elementColumns.map((column) => column.label)
		);
		expect(bodyRowsOf(table)[0].element().children).toHaveLength(4);
	});

	it('renders no selection column without selectionKey, though both labels are given', async () => {
		const { table } = await setup({ selectable: true, withoutSelectionKey: true });

		expect(table.getByRole('checkbox').elements()).toEqual([]);
		const [headerRow, firstRow] = table.getByRole('row').elements();
		expect([headerRow.children.length, firstRow.children.length]).toEqual([4, 4]);
	});

	it('leaves the selection column’s header an empty cell without selectAllLabel', async () => {
		const { table, checkbox } = await setupSelection({ withoutSelectAll: true });

		const first = table.getByRole('row').first().element().firstElementChild!;
		expect([first.localName, first.childElementCount]).toEqual(['td', 0]);
		expect(textsOf(table.getByRole('columnheader').elements())).toEqual(
			elementColumns.map((column) => column.label)
		);
		await expect.element(checkbox('Select Oxygen')).toBeVisible();
	});

	it('draws a checked box in the accent color, with a check mark, and a mixed one with a dash', async () => {
		overrideAccent();
		const { box } = await setupSelection({ selection: ['O'] });

		expect(background(box('Select Oxygen'))).toBe('oklch(0.5 0.2 140)');
		expect(background(box('Select Hydrogen'))).not.toBe('oklch(0.5 0.2 140)');
		expect(background(box('Select all'))).toBe('oklch(0.5 0.2 140)');
		const visible = (element: Element, mark: string) =>
			getComputedStyle(element.querySelector(`.${mark}`)!).display !== 'none';
		expect([visible(box('Select Oxygen'), 'check'), visible(box('Select Oxygen'), 'dash')]).toEqual(
			[true, false]
		);
		expect([visible(box('Select all'), 'check'), visible(box('Select all'), 'dash')]).toEqual([
			false,
			true
		]);
		expect(box('Select Oxygen').querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
	});

	it('draws a focus ring in the accent color around the focused checkbox’s box', async () => {
		overrideAccent();
		await roomForTheTable();
		const { selectAll, box } = await setupSelection();

		await focusByTab(selectAll);

		expectAccentFocusRing(box('Select all'));
	});

	it('centers the box on the first line of its row', async () => {
		const { checkbox, box } = await setupSelection();

		const row = checkbox('Select Oxygen').element().closest('tr')!;
		const text = textRect(row.querySelector('th')!);
		const drawn = rect(box('Select Oxygen'));
		const offset = (drawn.top + drawn.bottom) / 2 - (text.top + text.bottom) / 2;
		expect(Math.abs(offset)).toBeLessThanOrEqual(1);
	});

	it('puts the selection column at the right in right-to-left text', async () => {
		rightToLeftPage();
		await roomForTheTable();
		const { table, checkbox, header } = await setupSelection();
		// Wider than its content, which a style on the scroller around it wouldn't make it.
		table.element().style.inlineSize = '40rem';

		const cell = rect(checkbox('Select Oxygen').element().closest('td')!);
		expect(cell.right).toBeCloseTo(rect(table.element()).right, 0);
		// As narrow as its box and padding, though the table has room to spare.
		expect(cell.width).toBeCloseTo(16 + 2 * 12, 0);
		expect(rect(header('Element').element()).right).toBeLessThanOrEqual(cell.left + 1);
	});

	it.each([
		['checked', 'Select Oxygen'],
		['mixed', 'Select all']
	])('draws a %s box in the selected item colors in forced colors mode', async (_, name) => {
		await forceColors();
		const { box } = await setupSelection({ selection: ['O'] });
		const [selected, selectedText] = systemColors('SelectedItem', 'SelectedItemText');

		expect(background(box(name))).toBe(selected);
		expect(getComputedStyle(box(name)).borderTopColor).toBe(selected);
		expect(getComputedStyle(box(name)).color).toBe(selectedText);
	});

	it('keeps an unchecked box’s border and a focused box’s ring in forced colors mode', async () => {
		await forceColors();
		await roomForTheTable();
		const { checkbox, box } = await setupSelection();

		await focusByTab(checkbox('Select all'));

		const unchecked = getComputedStyle(box('Select Oxygen'));
		expect([unchecked.borderTopStyle, unchecked.borderTopWidth]).toEqual(['solid', '1px']);
		expectForcedFocusRing(box('Select all'));
	});

	// Safari has no forced colors mode, so WebKit matches the media query but forces no colors.
	it.skipIf(server.browser === 'webkit')(
		'draws an unchecked box’s border in the forced text color',
		async () => {
			await forceColors();
			const { box } = await setupSelection();

			const [canvasText] = systemColors('CanvasText');
			expect(getComputedStyle(box('Select Oxygen')).borderTopColor).toBe(canvasText);
		}
	);
});

describe('Table header snippet', () => {
	it('renders each column’s header through the snippet, inside a sortable column’s button', async () => {
		const { header, sortButton } = await setup({ withHeader: true });

		for (const { label, sortable } of elementColumns) {
			const em = header(label).element().querySelector('em');
			expect(em?.textContent).toBe(label);
			expect(sortable ? sortButton(label).element().contains(em) : true).toBe(true);
		}
		await expect.element(sortButton('Element')).toHaveAccessibleName('Element');
	});

	it('takes a control in the header of a column that isn’t sortable', async () => {
		const onclick = vi.fn();
		// A control only where the column isn't sortable: a sort button can't hold one.
		const header = createRawSnippet((column: () => TableColumn<ChemicalElement>) => ({
			render: () =>
				column().sortable
					? `<span>${column().label}</span>`
					: `<button type="button">${column().label} help</button>`,
			setup: (element) => {
				element.addEventListener('click', onclick);
			}
		}));
		const { table } = await setup({ header });
		const massHeader = table.getByRole('columnheader', { name: 'Atomic mass help' });

		await massHeader.getByRole('button').click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(massHeader.getByRole('button').elements()).toHaveLength(1);
		await expect.element(massHeader.getByRole('button')).toHaveAccessibleName('Atomic mass help');
	});
});

describe('Table attributes', () => {
	it('merges a consumer class with its own on its root, and sizes the root by style', async () => {
		await roomForTheTable();
		const { table } = await setup({ class: ['wide', { hidden: false }], style: 'width: 40rem' });

		const root = table.element().parentElement!;
		expect(root.classList).toContain('table');
		expect(root.classList).toContain('wide');
		expect(root.classList).not.toContain('hidden');
		expect(root.style.width).toBe('40rem');
		expect(table.element().classList).not.toContain('wide');
		expect(rect(root).width).toBe(640);
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.tinted { color: oklch(40% 0.1 100) }</style>');
		const { table } = await setup({ class: 'tinted' });

		expect(getComputedStyle(table.element()).color).toBe('oklch(0.4 0.1 100)');
	});

	it('passes other attributes to the table', async () => {
		const { table } = await setup({ 'data-testid': 'elements', id: 'periodic' });

		await expect.element(table).toHaveAttribute('data-testid', 'elements');
		await expect.element(table).toHaveAttribute('id', 'periodic');
	});

	it('binds ref to the table', async () => {
		let ref: HTMLTableElement | null | undefined;
		await render(Table<ChemicalElement>, {
			rows: chemicalElements,
			columns: elementColumns,
			caption: 'Elements',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('table').element());
	});
});

describe('Table overflow', () => {
	/** Renders the table into a container `width` wide, between buttons named Before and After. */
	async function setupIn(width: string, props: Partial<FixtureProps> = {}) {
		const container = betweenButtons();
		container.style.cssText = `width: ${width}`;
		const result = await render(TableFixture, {
			target: container,
			props: { caption: 'Elements', ...props }
		});
		const table = page.getByRole('table');
		const scroller = table.element().parentElement!;
		return { ...result, container, table, scroller };
	}

	const before = () => page.getByRole('button', { name: 'Before' });

	it('fills its container, with the table at its own width, and takes no tab stop or role where it fits', async () => {
		const { table, scroller } = await setupIn('60rem');

		expect(rect(scroller).width).toBe(960);
		expect(rect(table.element()).width).toBeLessThan(960);
		expect(scroller.hasAttribute('tabindex')).toBe(false);
		expect(scroller.hasAttribute('role')).toBe(false);
		expect(scroller.hasAttribute('aria-labelledby')).toBe(false);

		await before().click();
		await userEvent.tab();
		await expect.element(table.getByRole('button', { name: 'Element' })).toHaveFocus();
	});

	it('scrolls sideways inside its container when wider, leaving the page unscrolled', async () => {
		// A grid track sizes to its items' min-content contributions, which a scroller mustn't pass on.
		const { scroller } = await setupIn('12rem; display: grid', { withDiscovery: true });

		expect(rect(scroller).width).toBe(192);
		expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
		expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
	});

	it('is a tab stop and a region named by the caption while it overflows, so the keyboard can scroll it', async () => {
		const { scroller } = await setupIn('12rem');

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		const region = page.getByRole('region', { name: 'Elements' });
		expect(region.element()).toBe(scroller);
		await before().click();
		await userEvent.tab();
		await expect.element(region).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');

		await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
	});

	it('names the region from the table’s aria-label without a caption', async () => {
		await setupIn('12rem', { caption: undefined, 'aria-label': 'Elements list' });

		await expect.element(page.getByRole('region', { name: 'Elements list' })).toBeInTheDocument();
	});

	it('names the region from the table’s aria-label, over its caption', async () => {
		await setupIn('12rem', { 'aria-label': 'Elements list' });

		await expect.element(page.getByRole('region', { name: 'Elements list' })).toBeInTheDocument();
		expect(page.getByRole('region').elements()).toHaveLength(1);
	});

	it('renames the region when the table’s name changes after mount', async () => {
		const { scroller, rerender } = await setupIn('12rem', {
			caption: undefined,
			'aria-label': 'Elements list'
		});
		await expect.poll(() => scroller.getAttribute('role')).toBe('region');

		await rerender({ 'aria-label': 'Light elements' });
		await expect.element(page.getByRole('region', { name: 'Light elements' })).toBeInTheDocument();

		await rerender({ 'aria-label': undefined, caption: 'Elements' });
		await expect.element(page.getByRole('region', { name: 'Elements' })).toBeInTheDocument();
	});

	it('names the region from the table’s aria-labelledby, over its caption', async () => {
		addToBody('<h2 id="heading">The light elements</h2>');
		await setupIn('12rem', { 'aria-labelledby': 'heading' });

		await expect
			.element(page.getByRole('region', { name: 'The light elements' }))
			.toBeInTheDocument();
	});

	it('follows a container that narrows or widens after mount', async () => {
		const { container, scroller } = await setupIn('60rem');

		container.style.width = '12rem';
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		expect(scroller.getAttribute('role')).toBe('region');

		container.style.width = '60rem';
		await expect.poll(() => scroller.hasAttribute('tabindex')).toBe(false);
		expect(scroller.hasAttribute('role')).toBe(false);
		await before().click();
		await userEvent.tab();
		await expect.element(page.getByRole('button', { name: 'Element' })).toHaveFocus();
	});

	it('follows a table that grows past its width after mount', async () => {
		await roomForTheTable();
		const { table, scroller } = await setupIn('30rem');
		await expect.poll(() => scroller.hasAttribute('tabindex')).toBe(false);
		// The scroller's own box mustn't change, or watching it alone would catch the change: classic
		// scrollbars would take room as the table starts to overflow (overlay ones, as on macOS, take
		// none), and the table grows shorter as its text unwraps.
		scroller.style.scrollbarWidth = 'none';
		scroller.style.blockSize = `${scroller.clientHeight}px`;
		// Past the observers' first report, which would see the change whatever they watch.
		await frames();

		// Not through props, which would rebuild the attachment: only watching the table catches it.
		table.element().style.minInlineSize = '60rem';

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
	});

	it('shows a focus ring in the accent color on the focused scroller', async () => {
		overrideAccent();
		const { scroller } = await setupIn('12rem');
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');

		await before().click();
		await userEvent.tab();

		expectAccentFocusRing(scroller);
		// Inside the scroller, so an ancestor that clips its overflow, such as a pane, keeps it.
		expect(getComputedStyle(scroller).outlineOffset).toBe('-2px');
	});

	it('keeps the scroller’s focus ring in forced colors mode', async () => {
		await forceColors();
		const { scroller } = await setupIn('12rem');
		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');

		await before().click();
		await userEvent.tab();

		expectForcedFocusRing(scroller);
	});

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit')(
		'draws the scroller’s focus ring in a forced color, not the accent',
		async () => {
			await forceColors();
			overrideAccent();
			const { scroller } = await setupIn('12rem');
			await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');

			await before().click();
			await userEvent.tab();

			expect(systemColors('CanvasText', 'Highlight')).toContain(
				getComputedStyle(scroller).outlineColor
			);
		}
	);

	it('is a tab stop but no region while it overflows with nothing to name the table', async () => {
		const { scroller } = await setupIn('12rem', { caption: undefined });

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		expect(scroller.hasAttribute('role')).toBe(false);
		expect(page.getByRole('region').elements()).toEqual([]);
	});

	it('puts the table at the scroller’s right in right-to-left text', async () => {
		rightToLeftPage();
		const { table, scroller } = await setupIn('60rem');

		expect(rect(table.element()).width).toBeLessThan(rect(scroller).width);
		expect(rect(table.element()).right).toBeCloseTo(rect(scroller).right, 0);
	});
});

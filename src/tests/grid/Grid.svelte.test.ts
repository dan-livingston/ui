import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Grid, type TableSort } from '#lib';
import { tabStops as tabStopsIn } from '#lib/focus/tab-stops.js';
import { expectAccentFocusRing, overrideAccent } from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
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
import { bodyRowsOf, cellsOf, firstColumnOf, textsOf } from '../fixtures/element-texts.js';
import GridFixture from '../fixtures/GridFixture.svelte';
import { hoverOutside } from '../fixtures/hover.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { drawnArrows, labelTextRect, rect, textRect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

type FixtureProps = ComponentProps<typeof GridFixture>;

/** Rows enough for Page Down to move a full page and then stop at the last row. */
const manyElements: ChemicalElement[] = Array.from({ length: 15 }, (_, index) => ({
	name: `Element ${index + 1}`,
	symbol: `E${index + 1}`,
	number: index + 1,
	mass: index + 1.5
}));

async function setup(props: Partial<FixtureProps> = {}) {
	const onsortchange = vi.fn();
	const result = await render(GridFixture, {
		caption: 'Elements',
		rowHeader: 'name',
		onsortchange,
		...props
	});
	const grid = page.getByRole('grid');
	const header = (name: string) => grid.getByRole('columnheader', { name, exact: true });
	const sortButton = (name: string) => header(name).getByRole('button');
	const rowHeader = (name: string) => grid.getByRole('rowheader', { name, exact: true });
	const gridCell = (name: string) => grid.getByRole('gridcell', { name, exact: true });
	const bodyRows = () => bodyRowsOf(grid);
	/** The text of each body row's cells, in order. */
	const shownRows = () => bodyRows().map((row) => textsOf(cellsOf(row)));
	/** The element names down the first column, in the order shown. */
	const shownNames = () => firstColumnOf(grid);
	/** The elements in the grid Tab stops on. */
	const tabStops = () => tabStopsIn(grid.element());
	return {
		...result,
		onsortchange,
		grid,
		header,
		sortButton,
		rowHeader,
		gridCell,
		bodyRows,
		shownRows,
		shownNames,
		tabStops
	};
}

describe('Grid', () => {
	it('is a grid named by its caption, shown above it', async () => {
		const { grid } = await setup();

		await expect.element(grid).toHaveAccessibleName('Elements');
		const caption = grid.getByText('Elements').element();
		expect(caption.localName).toBe('caption');
		expect(grid.element().localName).toBe('table');
		expect(rect(caption).bottom).toBeLessThanOrEqual(
			rect(grid.getByRole('row').first().element()).top
		);
	});

	it('renders no caption without one, and takes its name from aria-label', async () => {
		const { grid } = await setup({ caption: undefined, 'aria-label': 'Elements list' });

		await expect.element(grid).toHaveAccessibleName('Elements list');
		expect(grid.element().querySelector('caption')).toBeNull();
	});

	it('takes its name from a consumer aria-labelledby', async () => {
		addToBody('<h2 id="heading">The light elements</h2>');
		const { grid } = await setup({ caption: undefined, 'aria-labelledby': 'heading' });

		await expect.element(grid).toHaveAccessibleName('The light elements');
	});

	it('heads each column with its label, in order', async () => {
		const { grid } = await setup();

		expect(textsOf(grid.getByRole('columnheader').elements())).toEqual(
			elementColumns.map((column) => column.label)
		);
		for (const header of grid.getByRole('columnheader').all()) {
			expect(header.element().localName).toBe('th');
			await expect.element(header).toHaveAttribute('scope', 'col');
		}
	});

	it('shows a row for each item, in the order given, with a grid cell for each column', async () => {
		const { shownRows, grid } = await setup({ rowHeader: undefined });

		expect(shownRows()).toEqual(
			chemicalElements.map(({ name, symbol, number, mass }) => [
				name,
				symbol,
				String(number),
				String(mass)
			])
		);
		expect(grid.getByRole('gridcell').all()).toHaveLength(chemicalElements.length * 4);
	});

	it('heads each row with its cell in the row header column', async () => {
		const { grid, rowHeader, gridCell } = await setup();

		expect(textsOf(grid.getByRole('rowheader').elements())).toEqual(namesOf(chemicalElements));
		await expect.element(rowHeader('Hydrogen')).toHaveAttribute('scope', 'row');
		await expect.element(gridCell('Hydrogen')).not.toBeInTheDocument();
		await expect.element(gridCell('H')).toBeVisible();
	});

	it('heads no rows without a row header column', async () => {
		const { grid, gridCell } = await setup({ rowHeader: undefined });

		expect(grid.getByRole('rowheader').all()).toEqual([]);
		await expect.element(gridCell('Hydrogen')).toBeVisible();
	});
});

describe('Grid keyboard', () => {
	it('takes one tab stop, entering on the first column header', async () => {
		const { header, tabStops } = await setup({
			columns: elementColumns.map((column) => ({ ...column, sortable: false }))
		});
		const after = addToBody('<button type="button">After</button>');

		await focusByTab(header('Element'));
		expect(tabStops()).toEqual([header('Element').element()]);

		await userEvent.tab();
		expect(document.activeElement).toBe(after);
	});

	it('enters on a sortable first column’s sort button', async () => {
		const { sortButton, tabStops } = await setup();

		await focusByTab(sortButton('Element'));
		expect(tabStops()).toEqual([sortButton('Element').element()]);
	});

	it('moves focus one cell with each arrow key, through the headers and the rows', async () => {
		const { sortButton, header, rowHeader, gridCell } = await setup();
		await focusByTab(sortButton('Element'));

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(sortButton('Symbol')).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		await expect.element(header('Atomic mass')).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(gridCell('15.999')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(gridCell('8')).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(gridCell('1')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		await expect.element(rowHeader('Hydrogen')).toHaveFocus();
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(rowHeader('Oxygen')).toHaveFocus();
	});

	it('keeps focus where it is at each edge rather than wrapping', async () => {
		const { sortButton, header, rowHeader, gridCell } = await setup();
		await focusByTab(sortButton('Element'));

		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(sortButton('Element')).toHaveFocus();
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(sortButton('Element')).toHaveFocus();
		await userEvent.keyboard('{End}');
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(header('Atomic mass')).toHaveFocus();
		await userEvent.keyboard('{Control>}{End}{/Control}');
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(gridCell('4.0026')).toHaveFocus();
		await userEvent.keyboard('{Home}');
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(rowHeader('Helium')).toHaveFocus();
	});

	it('keeps the arrow keys from scrolling the page', async () => {
		const { gridCell } = await setup();
		addToBody('<div style="block-size: 300vh; inline-size: 300vw"></div>');
		await gridCell('4.0026').click();
		const { scrollX, scrollY } = window;

		await userEvent.keyboard('{ArrowDown}{ArrowRight}');

		await expect.element(gridCell('4.0026')).toHaveFocus();
		expect([window.scrollX, window.scrollY]).toEqual([scrollX, scrollY]);
	});

	it('swaps Left and Right in right-to-left text', async () => {
		rightToLeftPage();
		const { sortButton } = await setup();
		await focusByTab(sortButton('Element'));

		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(sortButton('Symbol')).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(sortButton('Element')).toHaveFocus();
	});

	it('goes to either end of the row with Home and End', async () => {
		const { rowHeader, gridCell } = await setup();
		await rowHeader('Iron').click();

		await userEvent.keyboard('{End}');
		await expect.element(gridCell('55.845')).toHaveFocus();
		await userEvent.keyboard('{Home}');
		await expect.element(rowHeader('Iron')).toHaveFocus();
	});

	it('goes to the first and last cell of the grid with Control+Home and Control+End', async () => {
		const { sortButton, gridCell } = await setup();
		await gridCell('Fe').click();

		await userEvent.keyboard('{Control>}{End}{/Control}');
		await expect.element(gridCell('4.0026')).toHaveFocus();
		await userEvent.keyboard('{Control>}{Home}{/Control}');
		await expect.element(sortButton('Element')).toHaveFocus();
	});

	it('moves ten rows with Page Down and Page Up, stopping at the last and first rows', async () => {
		const { sortButton, gridCell } = await setup({ rows: manyElements });
		await focusByTab(sortButton('Element'));
		await userEvent.keyboard('{ArrowRight}');

		await userEvent.keyboard('{PageDown}');
		await expect.element(gridCell('E10')).toHaveFocus();
		await userEvent.keyboard('{PageDown}');
		await expect.element(gridCell('E15')).toHaveFocus();
		await userEvent.keyboard('{PageUp}');
		await expect.element(gridCell('E5')).toHaveFocus();
		await userEvent.keyboard('{PageUp}');
		await expect.element(sortButton('Symbol')).toHaveFocus();
	});

	it('leaves arrows held with Alt to the browser', async () => {
		const { gridCell } = await setup();
		await gridCell('Fe').click();
		const allowed = keyDefaultAllowed();

		await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');

		await expect.element(gridCell('Fe')).toHaveFocus();
		expect(allowed()).toBe(true);
	});

	it('keeps the tab stop on the cell focus was last on', async () => {
		const { gridCell, tabStops } = await setup();
		const after = addToBody('<button type="button">After</button>');
		await gridCell('Fe').click();
		expect(tabStops()).toEqual([gridCell('Fe').element()]);

		await userEvent.tab();
		expect(document.activeElement).toBe(after);
		await userEvent.tab({ shift: true });

		await expect.element(gridCell('Fe')).toHaveFocus();
	});

	it('focuses a cell that is clicked, making it the tab stop', async () => {
		const { gridCell, rowHeader, tabStops } = await setup();

		await gridCell('12.011').click();

		await expect.element(gridCell('12.011')).toHaveFocus();
		expect(tabStops()).toEqual([gridCell('12.011').element()]);
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(gridCell('55.845')).toHaveFocus();
		await userEvent.keyboard('{Home}');
		await expect.element(rowHeader('Iron')).toHaveFocus();
	});

	it('moves the tab stop onto the last row left when the row it was on goes', async () => {
		const { gridCell, rowHeader, tabStops, rerender } = await setup();
		await gridCell('4.0026').click();
		await rerender({ rows: chemicalElements.slice(0, 3) });

		await expect.poll(tabStops).toEqual([gridCell('55.845').element()]);
		expect(rowHeader('Helium').query()).toBeNull();
	});

	it('draws a focus ring in the accent color inside the focused cell', async () => {
		overrideAccent();
		const { gridCell, header, sortButton } = await setup({ style: 'width: 40rem' });
		await focusByTab(sortButton('Element'));
		await userEvent.keyboard('{End}');

		expectAccentFocusRing(header('Atomic mass').element());
		await userEvent.keyboard('{ArrowDown}');
		const cell = gridCell('15.999').element();
		expectAccentFocusRing(cell);
		expect(getComputedStyle(cell).outlineOffset).toBe('-2px');
	});

	it('keeps the focus ring and rules in forced colors mode', async () => {
		await forceColors();
		const { gridCell } = await setup();
		await gridCell('Fe').click();
		await userEvent.keyboard('{ArrowRight}');

		const focused = getComputedStyle(gridCell('26').element());
		expect([focused.outlineStyle, focused.outlineWidth]).toEqual(['solid', '2px']);
		expect([focused.borderBottomStyle, focused.borderBottomWidth]).toEqual(['solid', '1px']);
	});
});

describe('Grid sorting', () => {
	it('makes a sortable column’s header a button named by its label, and no other', async () => {
		const { grid, header, sortButton } = await setup();

		for (const name of ['Element', 'Symbol', 'Atomic number']) {
			await expect.element(sortButton(name)).toHaveAccessibleName(name);
			await expect.element(sortButton(name)).toHaveAttribute('type', 'button');
		}
		expect(header('Atomic mass').getByRole('button').all()).toEqual([]);
		expect(grid.getByRole('button').all()).toHaveLength(3);
	});

	it('marks no column sorted, and keeps the given order, until a header is pressed', async () => {
		const { grid, shownNames } = await setup();

		expect(grid.element().querySelectorAll('[aria-sort]')).toHaveLength(0);
		expect(shownNames()).toEqual(namesOf(chemicalElements));
	});

	it('sorts ascending, then descending, by a column whose header is pressed, marking only it', async () => {
		const { grid, header, sortButton, shownNames, onsortchange } = await setup();

		await sortButton('Element').click();

		expect(shownNames()).toEqual(['Carbon', 'Helium', 'Hydrogen', 'Iron', 'Oxygen']);
		await expect.element(header('Element')).toHaveAttribute('aria-sort', 'ascending');
		expect(grid.element().querySelectorAll('[aria-sort]')).toHaveLength(1);

		await sortButton('Element').click();

		expect(shownNames()).toEqual(['Oxygen', 'Iron', 'Hydrogen', 'Helium', 'Carbon']);
		await expect.element(header('Element')).toHaveAttribute('aria-sort', 'descending');
		expect(onsortchange.mock.calls).toEqual([
			[sortedBy('name', 'ascending')],
			[sortedBy('name', 'descending')]
		]);
	});

	it('sorts from the keyboard with Enter and Space, keeping focus on the header', async () => {
		const { header, sortButton, shownNames } = await setup();
		await focusByTab(sortButton('Element'));
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');

		await userEvent.keyboard('{Enter}');
		await expect.element(header('Atomic number')).toHaveAttribute('aria-sort', 'ascending');
		await userEvent.keyboard(' ');

		await expect.element(header('Atomic number')).toHaveAttribute('aria-sort', 'descending');
		expect(shownNames()).toEqual(['Iron', 'Oxygen', 'Carbon', 'Helium', 'Hydrogen']);
		await expect.element(sortButton('Atomic number')).toHaveFocus();
	});

	it('keeps the tab stop on the focused cell as its row moves in a sort', async () => {
		const { gridCell, tabStops, rerender } = await setup();
		const after = addToBody('<button type="button">After</button>');
		await gridCell('Fe').click();

		await rerender({ sort: sortedBy('name', 'ascending') });

		await expect.poll(tabStops).toEqual([gridCell('Fe').element()]);
		await userEvent.tab();
		expect(document.activeElement).toBe(after);
		await userEvent.tab({ shift: true });
		await expect.element(gridCell('Fe')).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(gridCell('O')).toHaveFocus();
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
		const { grid, shownNames } = await setup({ sort: sortedBy('mass', 'descending') });

		expect(shownNames()).toEqual(namesOf(chemicalElements));
		expect(grid.element().querySelectorAll('[aria-sort]')).toHaveLength(0);
	});

	it('follows a new sort from the parent', async () => {
		const { header, shownNames, rerender } = await setup();

		await rerender({ sort: sortedBy('symbol', 'ascending') });

		expect(shownNames()).toEqual(['Carbon', 'Iron', 'Hydrogen', 'Helium', 'Oxygen']);
		await expect.element(header('Symbol')).toHaveAttribute('aria-sort', 'ascending');
	});

	it('writes the sort to a bound sort', async () => {
		let sort: TableSort | undefined;
		await render(Grid<ChemicalElement>, {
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
		const app = mount(Grid<ChemicalElement>, { target: document.body, props });
		onTestFinished(() => unmount(app));
		const grid = page.getByRole('grid');
		await grid.getByRole('button', { name: 'Element' }).click();

		props.rows = [...chemicalElements, { name: 'Neon', symbol: 'Ne', number: 10, mass: 20.18 }];
		flushSync();

		expect(firstColumnOf(grid)).toEqual(['Carbon', 'Helium', 'Hydrogen', 'Iron', 'Neon', 'Oxygen']);
	});

	it('takes a click anywhere in a sortable header cell', async () => {
		const { header, onsortchange } = await setup({ style: 'width: 16rem' });

		await header('Symbol').click({ position: { x: 2, y: 2 } });

		expect(onsortchange).toHaveBeenCalledExactlyOnceWith(sortedBy('symbol', 'ascending'));
	});

	it('shows a sortable header’s direction with an arrow hidden from assistive technology, after its label', async () => {
		const { sortButton } = await setup();
		const button = sortButton('Element').element();
		const icon = button.querySelector('svg')!;
		expect(icon.getAttribute('aria-hidden')).toBe('true');
		expect(rect(icon).left).toBeGreaterThanOrEqual(labelTextRect(button).right);

		expect(drawnArrows(button)).toEqual(['up', 'down']);
		await sortButton('Element').click();
		expect(drawnArrows(button)).toEqual(['up']);
		await sortButton('Element').click();
		expect(drawnArrows(button)).toEqual(['down']);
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

	it('draws a sort button’s label in the accent color while hovered', async () => {
		overrideAccent();
		const { sortButton } = await setup();
		await hoverOutside();

		await sortButton('Symbol').hover();

		expect(getComputedStyle(sortButton('Symbol').element()).color).toBe('oklch(0.5 0.2 140)');
	});

	it('draws a focus ring in the accent color on the focused sort button', async () => {
		overrideAccent();
		const { sortButton } = await setup();

		await focusByTab(sortButton('Element'));

		expectAccentFocusRing(sortButton('Element').element());
	});

	it('draws an unsorted arrow in the button text color and keeps the sorted arrow in forced colors mode', async () => {
		await forceColors();
		const { sortButton } = await setup({ sort: sortedBy('name', 'descending') });

		const [buttonText] = systemColors('ButtonText');
		const unsorted = sortButton('Symbol').element().querySelector('svg')!;
		expect(getComputedStyle(unsorted).stroke).toBe(buttonText);
		expect(drawnArrows(sortButton('Element').element())).toEqual(['down']);
	});

	// Safari has no forced colors mode, so WebKit matches the media query but forces no colors.
	it.skipIf(server.browser === 'webkit')(
		'draws labels and cells in the forced text colors',
		async () => {
			await forceColors();
			const { sortButton, gridCell } = await setup();

			const [buttonText, canvasText] = systemColors('ButtonText', 'CanvasText');
			expect(getComputedStyle(sortButton('Symbol').element()).color).toBe(buttonText);
			const cell = getComputedStyle(gridCell('O').element());
			expect([cell.color, cell.borderBottomColor]).toEqual([canvasText, canvasText]);
		}
	);
});

describe('Grid cells with widgets', () => {
	it('passes focus to a cell’s one widget, which alone holds the tab stop', async () => {
		const { grid, sortButton, tabStops } = await setup({ withLinks: true });
		const link = (name: string) => grid.getByRole('link', { name });
		await focusByTab(sortButton('Element'));

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(link('Oxygen')).toHaveFocus();
		expect(tabStops()).toEqual([link('Oxygen').element()]);
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(link('Hydrogen')).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(grid.getByRole('gridcell', { name: 'H', exact: true })).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(link('Hydrogen')).toHaveFocus();
	});

	it('keeps every widget but the tab stop’s out of the tab order', async () => {
		const { grid, sortButton } = await setup({ withLinks: true, withActions: true });
		const after = addToBody('<button type="button">After</button>');

		await focusByTab(sortButton('Element'));
		await userEvent.tab();

		expect(document.activeElement).toBe(after);
		for (const link of grid.getByRole('link').elements()) {
			expect((link as HTMLElement).tabIndex).toBe(-1);
		}
	});

	it('moves the tab stop as the widgets in its cell change', async () => {
		const { grid, gridCell, tabStops, rerender } = await setup({ withActions: true });
		const button = (name: string) => grid.getByRole('button', { name });
		const actions = gridCell('Copy Iron Remove Iron');
		await actions.click({ position: { x: 1, y: 1 } });
		expect(tabStops()).toEqual([actions.element()]);

		await rerender({ withActions: true, removeDisabled: true });
		await expect.poll(tabStops).toEqual([button('Copy Iron').element()]);

		await rerender({ withActions: true, removeDisabled: false });
		await expect.poll(tabStops).toEqual([actions.element()]);
		expect((button('Remove Iron').element() as HTMLElement).tabIndex).toBe(-1);
	});

	it('moves the tab stop as a widget in its cell turns inert', async () => {
		const { grid, gridCell, tabStops, rerender } = await setup({ withActions: true });
		await gridCell('Copy Iron Remove Iron').click({ position: { x: 1, y: 1 } });

		await rerender({ withActions: true, removeInert: true });

		await expect
			.poll(tabStops)
			.toEqual([grid.getByRole('button', { name: 'Copy Iron' }).element()]);
	});

	it('focuses a cell holding a widget that uses the arrow keys, such as a slider, rather than the widget', async () => {
		const { grid, gridCell } = await setup({ withSliders: true });
		const slider = grid.getByRole('slider', { name: 'Atomic number of Iron' });
		const sliderCell = slider.element().closest('td')!;
		await gridCell('Fe').click();

		await userEvent.keyboard('{ArrowRight}');
		expect(document.activeElement).toBe(sliderCell);
		expect((slider.element() as HTMLElement).tabIndex).toBe(-1);
		await userEvent.keyboard('{ArrowRight}');
		const range = grid.getByRole('slider', { name: 'Atomic mass of Iron' });
		expect(document.activeElement).toBe(range.element().closest('td'));

		await userEvent.keyboard('{ArrowLeft}{Enter}');
		await expect.element(slider).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(slider).toHaveFocus();
	});

	it('passes a click beside a cell’s one widget on to the widget', async () => {
		const { grid, rowHeader } = await setup({ withLinks: true, style: 'width: 40rem' });

		await rowHeader('Iron').click({ position: { x: 2, y: 2 } });

		await expect.element(grid.getByRole('link', { name: 'Iron' })).toHaveFocus();
	});

	it('focuses a cell holding several widgets, and moves into it with Enter', async () => {
		const { grid, gridCell, rowHeader } = await setup({ withActions: true });
		const button = (name: string) => grid.getByRole('button', { name });
		await rowHeader('Iron').click();
		await userEvent.keyboard('{End}');
		const actions = gridCell('Copy Iron Remove Iron');
		await expect.element(actions).toHaveFocus();

		await userEvent.keyboard('{Enter}');
		await expect.element(button('Copy Iron')).toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(actions).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(gridCell('26')).toHaveFocus();
	});

	it('moves between a cell’s widgets with the arrow keys once inside it, stopping at either end', async () => {
		const { grid, gridCell } = await setup({ withActions: true });
		const button = (name: string) => grid.getByRole('button', { name });
		await gridCell('Copy Iron Remove Iron').click({ position: { x: 1, y: 1 } });
		await userEvent.keyboard('{Enter}');

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Remove Iron')).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(button('Remove Iron')).toHaveFocus();
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(button('Copy Iron')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(button('Copy Iron')).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(button('Remove Iron')).toHaveFocus();
	});

	it('swaps Left and Right between a cell’s widgets in right-to-left text', async () => {
		rightToLeftPage();
		const { grid, gridCell } = await setup({ withActions: true });
		await gridCell('Fe').click();
		await userEvent.keyboard('{End}{Enter}{ArrowLeft}');

		await expect.element(grid.getByRole('button', { name: 'Remove Iron' })).toHaveFocus();
	});

	it('moves into a cell with F2 and back out with F2', async () => {
		const { grid, gridCell } = await setup({ withActions: true });
		const actions = gridCell('Copy Iron Remove Iron');
		await actions.click({ position: { x: 1, y: 1 } });
		await expect.element(actions).toHaveFocus();

		await userEvent.keyboard('{F2}');
		await expect.element(grid.getByRole('button', { name: 'Copy Iron' })).toHaveFocus();
		await userEvent.keyboard('{F2}');
		await expect.element(actions).toHaveFocus();
	});

	it('moves between a cell’s widgets with Tab and Shift+Tab, wrapping within the cell', async () => {
		const { grid, gridCell } = await setup({ withActions: true });
		const button = (name: string) => grid.getByRole('button', { name });
		await gridCell('Copy Iron Remove Iron').click({ position: { x: 1, y: 1 } });
		await userEvent.keyboard('{Enter}');

		await userEvent.tab();
		await expect.element(button('Remove Iron')).toHaveFocus();
		await userEvent.tab();
		await expect.element(button('Copy Iron')).toHaveFocus();
		await userEvent.tab({ shift: true });
		await expect.element(button('Remove Iron')).toHaveFocus();
	});

	it('presses a widget in a cell with Enter once inside it, and not with the Enter that moved in', async () => {
		const copy = vi.fn();
		const remove = vi.fn();
		const { grid, gridCell } = await setup({ withActions: true });
		grid.getByRole('button', { name: 'Copy Iron' }).element().addEventListener('click', copy);
		grid.getByRole('button', { name: 'Remove Iron' }).element().addEventListener('click', remove);
		await gridCell('Copy Iron Remove Iron').click({ position: { x: 1, y: 1 } });

		await userEvent.keyboard('{Enter}{Tab}{Enter}');

		expect(remove).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(copy).not.toHaveBeenCalled();
	});

	it('leaves typing on a cell holding a field that takes no text, such as a range input, to the cell', async () => {
		const { grid, gridCell } = await setup({ withSliders: true });
		const range = grid.getByRole('slider', { name: 'Atomic mass of Iron' });
		const rangeCell = range.element().closest('td')!;
		await gridCell('Fe').click();
		await userEvent.keyboard('{End}');
		expect(document.activeElement).toBe(rangeCell);

		await userEvent.keyboard('x');

		expect(document.activeElement).toBe(rangeCell);
	});

	it('keeps focus on a text field that is clicked, leaving the arrow keys to it', async () => {
		const { grid, tabStops } = await setup({ withInputs: true });
		const input = grid.getByRole('textbox', { name: 'Symbol of Iron' });

		await input.click();
		await userEvent.keyboard('{ArrowLeft}');

		await expect.element(input).toHaveFocus();
		expect(tabStops()).toEqual([input.element().closest('td')]);
	});

	it('focuses a cell holding a text field, leaving the arrow keys to the field once inside', async () => {
		const { grid, gridCell, rowHeader } = await setup({ withInputs: true });
		const input = grid.getByRole('textbox', { name: 'Symbol of Iron' });
		await rowHeader('Iron').click();

		await userEvent.keyboard('{ArrowRight}');
		const symbolCell = input.element().closest('td')!;
		expect(document.activeElement).toBe(symbolCell);

		await userEvent.keyboard('{F2}');
		await expect.element(input).toHaveFocus();
		await userEvent.keyboard('{End}{ArrowLeft}{ArrowRight}x');
		await expect.element(input).toHaveFocus();
		await expect.element(input).toHaveValue('Fex');

		await userEvent.keyboard('{Escape}');
		expect(document.activeElement).toBe(symbolCell);
		await userEvent.keyboard('{ArrowLeft}{ArrowRight}y');
		await expect.element(input).toHaveFocus();
		expect((input.element() as HTMLInputElement).value).toContain('y');
		await userEvent.keyboard('{Escape}');
		expect(document.activeElement).toBe(symbolCell);
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(gridCell('26')).toHaveFocus();
	});
});

describe('Grid empty', () => {
	it('shows the empty snippet across every column, in a cell the keyboard reaches', async () => {
		const { grid, bodyRows, sortButton } = await setup({
			rows: [],
			withEmpty: true,
			style: 'width: 40rem'
		});

		const rows = bodyRows();
		expect(rows).toHaveLength(1);
		const cell = rows[0].getByRole('gridcell');
		await expect.element(cell).toHaveTextContent('No elements found');
		await expect.element(cell).toHaveAttribute('colspan', '4');
		expect(rect(cell.element()).width).toBeCloseTo(rect(grid.element()).width, 0);

		await focusByTab(sortButton('Element'));
		await userEvent.keyboard('{End}{ArrowDown}');
		await expect.element(cell).toHaveFocus();
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(sortButton('Element')).toHaveFocus();
	});

	it('centers the empty snippet in the muted color', async () => {
		overrideToken('--ui-color-fg-muted', 'oklch(60% 0.1 200)');
		const { bodyRows } = await setup({ rows: [], withEmpty: true });

		const cell = bodyRows()[0].getByRole('gridcell').element();
		const text = textRect(cell);
		expect(text.left - rect(cell).left).toBeCloseTo(rect(cell).right - text.right, 0);
		expect(getComputedStyle(cell).color).toBe('oklch(0.6 0.1 200)');
	});

	it('shows only its headers while there are no rows and no empty snippet', async () => {
		const { bodyRows, sortButton } = await setup({ rows: [] });

		expect(bodyRows()).toEqual([]);
		await focusByTab(sortButton('Element'));
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(sortButton('Element')).toHaveFocus();
	});
});

describe('Grid layout', () => {
	it('lines up start columns at the start and end columns at the end', async () => {
		const { rowHeader, gridCell } = await setup();

		const hydrogen = rowHeader('Hydrogen').element();
		const number = gridCell('1').element();
		expect(textRect(hydrogen).left - rect(hydrogen).left).toBeCloseTo(12, 0);
		expect(rect(number).right - textRect(number).right).toBeCloseTo(12, 0);
		expect(getComputedStyle(number).fontVariantNumeric).toBe('tabular-nums');
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { grid, header, sortButton, rowHeader, gridCell } = await setup({
			style: 'width: 40rem'
		});
		const caption = grid.getByText('Elements').element();
		expect(textRect(caption).right).toBeCloseTo(rect(grid.element()).right, 0);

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
		const hydrogen = rowHeader('Hydrogen').element();
		expect(rect(hydrogen).right - textRect(hydrogen).right).toBeCloseTo(12, 0);
		const number = gridCell('1').element();
		expect(textRect(number).left - rect(number).left).toBeCloseTo(12, 0);
	});

	it('pads cells by the spacing tokens and rules rows with the border token', async () => {
		overrideToken('--ui-space-2', '5px');
		overrideToken('--ui-space-3', '15px');
		overrideToken('--ui-color-border', 'oklch(60% 0.1 200)');
		const { gridCell, header } = await setup();

		const cell = getComputedStyle(gridCell('O').element());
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

	it('sets headers, row headers and the caption in the heading tokens', async () => {
		overrideToken('--ui-font-weight-heading', '800');
		overrideToken('--ui-font-size-heading', '30px');
		const { grid, header, rowHeader, gridCell } = await setup();

		const caption = grid.getByText('Elements').element();
		expect(getComputedStyle(caption).fontSize).toBe('30px');
		expect(getComputedStyle(caption).fontWeight).toBe('800');
		expect(getComputedStyle(header('Atomic mass').element()).fontWeight).toBe('800');
		expect(getComputedStyle(rowHeader('Iron').element()).fontWeight).toBe('800');
		expect(getComputedStyle(gridCell('Fe').element()).fontWeight).toBe('400');
	});

	it('takes the surrounding font', async () => {
		const wrapper = fontWrapper();
		await render(Grid<ChemicalElement>, {
			target: wrapper,
			props: { rows: chemicalElements, columns: elementColumns, caption: 'Elements' }
		});

		const grid = page.getByRole('grid');
		expect(fontOf(grid.getByRole('gridcell', { name: 'O', exact: true }).element())).toEqual(
			fontOf(wrapper)
		);
		expect(fontOf(grid.getByRole('button', { name: 'Symbol' }).element())).toEqual(fontOf(wrapper));
	});

	it('renders each cell through the cell snippet', async () => {
		const { bodyRows } = await setup({ boldCells: true });

		const cells = cellsOf(bodyRows()[0]);
		expect(cells.map((cell) => cell.querySelector('strong')?.textContent)).toEqual([
			'Oxygen',
			'O',
			'8',
			'15.999'
		]);
	});
});

describe('Grid attributes', () => {
	it('merges a consumer class with its own and passes style through', async () => {
		const { grid } = await setup({ class: ['wide', { hidden: false }], style: 'width: 40rem' });

		await expect.element(grid).toHaveClass('grid', 'wide');
		await expect.element(grid).not.toHaveClass('hidden');
		expect(rect(grid.element()).width).toBe(640);
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.tinted { color: oklch(40% 0.1 100) }</style>');
		const { grid } = await setup({ class: 'tinted' });

		expect(getComputedStyle(grid.element()).color).toBe('oklch(0.4 0.1 100)');
	});

	it('passes other attributes to the grid', async () => {
		const { grid } = await setup({ 'data-testid': 'elements', id: 'periodic' });

		await expect.element(grid).toHaveAttribute('data-testid', 'elements');
		await expect.element(grid).toHaveAttribute('id', 'periodic');
	});

	it('calls a consumer onkeydown first, and skips its own when the consumer prevents it', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'ArrowDown') event.preventDefault();
		});
		const { sortButton } = await setup({ onkeydown });
		await focusByTab(sortButton('Element'));

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(sortButton('Element')).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(sortButton('Symbol')).toHaveFocus();
		expect(onkeydown).toHaveBeenCalledWith(expect.objectContaining({ key: 'ArrowRight' }));
	});

	it('calls a consumer onfocusin as well as its own', async () => {
		const onfocusin = vi.fn();
		const { gridCell, tabStops } = await setup({ onfocusin });

		await gridCell('Fe').click();

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ target: gridCell('Fe').element() })
		);
		expect(tabStops()).toEqual([gridCell('Fe').element()]);
	});

	it('binds ref to the grid', async () => {
		let ref: HTMLTableElement | null | undefined;
		await render(Grid<ChemicalElement>, {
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

		expect(ref).toBe(page.getByRole('grid').element());
	});
});

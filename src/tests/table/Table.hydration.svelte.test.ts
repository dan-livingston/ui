import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import TableFixture from '../fixtures/TableFixture.svelte';
import { firstColumnOf } from '../fixtures/element-texts.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { resizeViewport } from '../fixtures/viewport.js';

type FixtureProps = ComponentProps<typeof TableFixture>;

const fixturePath = new URL('../fixtures/TableFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) => hydrateFromServer(TableFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with a caption': { caption: 'Elements' },
	'without a caption': { 'aria-label': 'Elements' },
	'with a row header column': { caption: 'Elements', rowHeader: 'name' },
	sorted: { caption: 'Elements', sort: { column: 'number', direction: 'descending' } },
	'sorted by a column’s own compare': {
		caption: 'Elements',
		symbolByLength: true,
		sort: { column: 'symbol', direction: 'ascending' }
	},
	'with dates and missing values': { caption: 'Elements', withDiscovery: true },
	'with the cell snippet': { caption: 'Elements', boldCells: true },
	'with no rows and the empty snippet': { caption: 'Elements', rows: [], withEmpty: true },
	'with no rows': { caption: 'Elements', rows: [] },
	'with the header snippet': { caption: 'Elements', withHeader: true },
	'with rows selected': { caption: 'Elements', selectable: true, selection: ['H', 'Fe'] },
	'with every row selected': {
		caption: 'Elements',
		selectable: true,
		selection: ['O', 'H', 'Fe', 'C', 'He']
	},
	'selectable with no rows and the empty snippet': {
		caption: 'Elements',
		selectable: true,
		rows: [],
		withEmpty: true
	},
	'with a selection key and no row label': {
		caption: 'Elements',
		selectionKey: 'symbol',
		selectAllLabel: 'Select all'
	},
	'with both labels and no selection key': {
		caption: 'Elements',
		selectable: true,
		withoutSelectionKey: true
	},
	'selectable with no header label': {
		caption: 'Elements',
		selectable: true,
		withoutSelectAll: true
	},
	'with other attributes': { caption: 'Elements', 'data-test': 'elements' },
	'with a class and style': { caption: 'Elements', class: 'wide', style: 'width: 40rem' },
	'as two instances': { caption: 'Elements', copies: 2 }
};

describe('Table hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			// Room for every table, so none overflows and the scroller around it keeps the served HTML.
			await resizeViewport(1280, 896);
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('table').all()).toHaveLength((props.copies as number | undefined) ?? 1);
			expectAdopted(hydrated);
		}
	);

	it('shows the header checkbox mixed, and selects the last row, after hydrating', async () => {
		await hydrateFixture({
			caption: 'Elements',
			selectable: true,
			selection: ['O', 'H', 'Fe', 'C']
		});
		const table = page.getByRole('table');
		const selectAll = table.getByRole('checkbox', { name: 'Select all' });

		await expect.element(selectAll).toBePartiallyChecked();
		await table.getByRole('checkbox', { name: 'Select Helium' }).click();

		await expect.element(selectAll).toBeChecked();
		await expect.element(selectAll).not.toBePartiallyChecked();
	});

	it('makes the scroller a tab stop and a region after hydrating, while the table overflows', async () => {
		await hydrateFixture({ caption: 'Elements', selectable: true, withDiscovery: true });
		const table = page.getByRole('table');
		const scroller = table.element().parentElement!;

		await expect.poll(() => scroller.getAttribute('tabindex')).toBe('0');
		expect(page.getByRole('region', { name: 'Elements' }).element()).toBe(scroller);
	});

	it('sorts when a header is pressed after hydrating', async () => {
		await hydrateFixture({ caption: 'Elements', rowHeader: 'name' });
		const table = page.getByRole('table');

		await table.getByRole('button', { name: 'Element' }).click();

		await expect
			.element(table.getByRole('columnheader', { name: 'Element' }))
			.toHaveAttribute('aria-sort', 'ascending');
		expect(firstColumnOf(table)).toEqual(['Carbon', 'Helium', 'Hydrogen', 'Iron', 'Oxygen']);
	});
});

import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import TableFixture from '../fixtures/TableFixture.svelte';
import { firstColumnOf } from '../fixtures/element-texts.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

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
	'with other attributes': { caption: 'Elements', 'data-test': 'elements' },
	'as two instances': { caption: 'Elements', copies: 2 }
};

describe('Table hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('table').all()).toHaveLength((props.copies as number | undefined) ?? 1);
			expectAdopted(hydrated);
		}
	);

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

import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { focusByTab } from '../fixtures/focus.js';
import GridFixture from '../fixtures/GridFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof GridFixture>;

const fixturePath = new URL('../fixtures/GridFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) => hydrateFromServer(GridFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with a caption': { caption: 'Elements' },
	'without a caption': { 'aria-label': 'Elements' },
	'with a row header column': { caption: 'Elements', rowHeader: 'name' },
	'with no sortable column': {
		caption: 'Elements',
		columns: [
			{ key: 'name', label: 'Element' },
			{ key: 'symbol', label: 'Symbol' }
		]
	},
	sorted: { caption: 'Elements', sort: { column: 'number', direction: 'descending' } },
	'with the cell snippet': { caption: 'Elements', boldCells: true },
	'with no rows and the empty snippet': { caption: 'Elements', rows: [], withEmpty: true },
	'with no rows': { caption: 'Elements', rows: [] },
	'with other attributes': { caption: 'Elements', 'data-test': 'elements' },
	'as two instances': { caption: 'Elements', copies: 2 }
};

describe('Grid hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('grid').all()).toHaveLength((props.copies as number | undefined) ?? 1);
			expectAdopted(hydrated);
		}
	);

	it('takes the widgets of the cell snippet out of the tab order once mounted', async () => {
		const hydrated = await hydrateFixture({
			caption: 'Elements',
			rowHeader: 'name',
			withLinks: true,
			withActions: true
		});
		// The links and buttons the cell snippet renders are found only in the DOM.
		expectAdopted(hydrated, { except: ['tabindex'] });

		const grid = page.getByRole('grid');
		const widgets = grid
			.getByRole('link')
			.or(grid.getByRole('button', { name: /^(Copy|Remove)/ }))
			.elements();
		expect(widgets).toHaveLength(15);
		for (const widget of widgets) expect((widget as HTMLElement).tabIndex).toBe(-1);
	});

	it('moves focus with the arrow keys after hydrating', async () => {
		await hydrateFixture({ caption: 'Elements', rowHeader: 'name' });
		const grid = page.getByRole('grid');
		await focusByTab(grid.getByRole('button', { name: 'Element' }));

		await userEvent.keyboard('{ArrowDown}{ArrowRight}');

		await expect.element(grid.getByRole('gridcell', { name: 'O', exact: true })).toHaveFocus();
	});
});

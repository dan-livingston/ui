import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import PaginationFixture from '../fixtures/PaginationFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof PaginationFixture>;

const fixturePath = new URL('../fixtures/PaginationFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(PaginationFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'on the first page': {},
	'in the middle': { page: 10 },
	'on the last page': { page: 20 },
	'with a short count': { count: 3 },
	'with more siblings and boundaries': { page: 10, siblingCount: 2, boundaryCount: 2 },
	'with no siblings and more boundaries': { page: 10, siblingCount: 0, boundaryCount: 2 },
	'with page labels': { pageLabels: true },
	'in another locale': { locale: 'ar-EG', page: 12 },
	'as links': { links: true, page: 10 },
	'as links on the first page': { links: true },
	'with a custom label': { label: 'Results pages' },
	'with other attributes': { 'aria-labelledby': 'results', 'data-test': 'pages' },
	'as two instances': { copies: 2 }
};

describe('Pagination hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('navigation').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('changes page from its buttons after hydrating', async () => {
		await hydrateFixture({ page: 10 });

		await page.getByRole('button', { name: 'Next' }).click();

		await expect
			.element(page.getByRole('button', { name: '11', exact: true }))
			.toHaveAttribute('aria-current', 'page');
	});

	it('follows a new page from the parent after hydrating', async () => {
		const props = $state<FixtureProps>({ links: true });
		await hydrateFixture(props);

		props.page = 20;

		await expect
			.element(page.getByRole('link', { name: '20', exact: true }))
			.toHaveAttribute('aria-current', 'page');
		await expect
			.element(page.getByRole('link', { name: 'Next' }))
			.toHaveAttribute('aria-disabled', 'true');
	});
});

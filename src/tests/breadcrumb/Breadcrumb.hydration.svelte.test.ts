import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import BreadcrumbFixture from '../fixtures/BreadcrumbFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { trail } from '../fixtures/trail.js';

type FixtureProps = ComponentProps<typeof BreadcrumbFixture>;

const fixturePath = new URL('../fixtures/BreadcrumbFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(BreadcrumbFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with the default trail': {},
	'with a trail of one page': { items: trail.slice(0, 1) },
	'with the item and separator snippets': { boldItems: true, dotSeparator: true },
	'with a custom label': { label: 'You are here' },
	'with other attributes': { 'aria-labelledby': 'trail', 'data-test': 'crumbs' },
	'as two instances': { copies: 2 }
};

describe('Breadcrumb hydration', () => {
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

	it('follows a new trail after hydrating', async () => {
		const props = $state<FixtureProps>({});
		await hydrateFixture(props);
		const nav = page.getByRole('navigation', { name: 'Breadcrumb' });

		props.items = trail.slice(0, 2);

		await expect
			.element(nav.getByRole('link', { name: 'Docs' }))
			.toHaveAttribute('aria-current', 'page');
		expect(nav.getByRole('link').all()).toHaveLength(2);
	});
});

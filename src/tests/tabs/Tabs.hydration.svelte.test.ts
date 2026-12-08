import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import TabsFixture from '../fixtures/TabsFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { planets } from '../fixtures/planets.js';

type FixtureProps = ComponentProps<typeof TabsFixture>;

const fixturePath = new URL('../fixtures/TabsFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Planets', tabs: planets };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(TabsFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with the first tab selected': {},
	'with a selected value': { value: 'mars' },
	'when vertical': { orientation: 'vertical' },
	'named by a visible label': { label: undefined, 'aria-labelledby': 'planets-heading' },
	'with a tab snippet': { withTab: true },
	'with other attributes': { id: 'planet-tabs', 'data-test': 'planets' },
	'as two instances': { copies: 2 }
};

describe('Tabs hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('tablist').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('switches tabs after hydrating', async () => {
		await hydrateFixture();

		await userEvent.click(page.getByRole('tab', { name: 'Venus' }));

		await expect
			.element(page.getByRole('tab', { name: 'Venus' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(page.getByRole('tabpanel', { name: 'Venus' })).toBeVisible();
	});
});

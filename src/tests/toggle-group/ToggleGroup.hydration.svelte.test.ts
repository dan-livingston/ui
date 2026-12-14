import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ToggleGroupFixture from '../fixtures/ToggleGroupFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { planets } from '../fixtures/planets.js';

type FixtureProps = ComponentProps<typeof ToggleGroupFixture>;

const fixturePath = new URL('../fixtures/ToggleGroupFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Planets', items: planets };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(ToggleGroupFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with none pressed': {},
	'with a pressed value': { value: ['venus'] },
	'with several values, not multiple': { value: ['mars', 'mercury'] },
	'with several values pressed': { value: ['mercury', 'mars'], multiple: true },
	'when disabled': { disabled: true, value: ['mercury'] },
	'when vertical': { orientation: 'vertical' },
	'named by a visible label': { label: undefined, 'aria-labelledby': 'style-heading' },
	'with an item snippet': { withItem: true },
	'with other attributes': { id: 'text-style', 'data-test': 'styles' },
	'as two instances': { copies: 2 }
};

describe('ToggleGroup hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('toolbar').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('toggles items after hydrating', async () => {
		await hydrateFixture({ value: ['mercury'] });

		await userEvent.click(page.getByRole('button', { name: 'Venus' }));

		await expect
			.element(page.getByRole('button', { name: 'Venus' }))
			.toHaveAttribute('aria-pressed', 'true');
		await expect
			.element(page.getByRole('button', { name: 'Mercury' }))
			.toHaveAttribute('aria-pressed', 'false');
	});
});

import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import AccordionFixture from '../fixtures/AccordionFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { planets } from '../fixtures/planets.js';

type FixtureProps = ComponentProps<typeof AccordionFixture>;

const fixturePath = new URL('../fixtures/AccordionFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { items: planets };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(AccordionFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with every panel collapsed': {},
	'with an expanded panel': { value: ['mars'] },
	'with several expanded panels': { multiple: true, value: ['mercury', 'mars'] },
	'with a value naming several items when not multiple': { value: ['mars', 'mercury'] },
	'when not collapsible': { collapsible: false, value: ['venus'] },
	'with another heading level': { headingLevel: 2 },
	'without regions': { regions: false, value: ['venus'] },
	'with a header snippet': { withHeader: true },
	'with other attributes': { id: 'planets', 'data-test': 'planets' },
	'as two instances': { copies: 2 }
};

describe('Accordion hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('button').all()).toHaveLength(
				planets.length * ((overrides.copies as number | undefined) ?? 1)
			);
			expectAdopted(hydrated);
		}
	);

	it('expands a panel after hydrating', async () => {
		await hydrateFixture();

		await userEvent.click(page.getByRole('button', { name: 'Venus' }));

		await expect
			.element(page.getByRole('button', { name: 'Venus' }))
			.toHaveAttribute('aria-expanded', 'true');
		await expect.element(page.getByRole('region', { name: 'Venus' })).toBeVisible();
	});
});

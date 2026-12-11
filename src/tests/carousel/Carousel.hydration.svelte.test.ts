import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import CarouselFixture from '../fixtures/CarouselFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';
import { slides } from '../fixtures/slides.js';

type FixtureProps = ComponentProps<typeof CarouselFixture>;

const fixturePath = new URL('../fixtures/CarouselFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = {
	label: 'Landscapes',
	roleDescription: 'carousel',
	slideRoleDescription: 'slide',
	slides,
	previousLabel: 'Previous slide',
	nextLabel: 'Next slide'
};

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(CarouselFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'with the first slide shown': {},
	'with a value': { value: 'forests' },
	'with a picker': { pickerLabel: 'Choose a slide', value: 'lakes' },
	'with rotation': {
		rotation: { interval: 60_000, startLabel: 'Start rotation', stopLabel: 'Stop rotation' }
	},
	'named by a visible label': { label: undefined, 'aria-labelledby': 'landscapes-heading' },
	'with other attributes': { id: 'landscapes', 'data-test': 'landscapes' },
	'as two instances': { copies: 2, pickerLabel: 'Choose a slide' }
};

describe('Carousel hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('region').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('moves between slides after hydrating', async () => {
		await hydrateFixture({ pickerLabel: 'Choose a slide' });

		await userEvent.click(page.getByRole('button', { name: 'Next slide' }));

		await expect
			.element(page.getByRole('tab', { name: 'Lakes' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(page.getByRole('tabpanel', { name: 'Lakes' })).toBeVisible();
	});
});

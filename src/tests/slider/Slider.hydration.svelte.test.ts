import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import SliderFixture from '../fixtures/SliderFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof SliderFixture>;

const fixturePath = new URL('../fixtures/SliderFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(SliderFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with no value': {},
	'with a snapped value in a custom range': { value: 23, min: 10, max: 30, step: 5 },
	'with value text': { value: 30, withValueText: true },
	vertical: { value: 30, orientation: 'vertical' },
	'in a form': { value: 30, name: 'volume', form: 'settings' },
	disabled: { disabled: true, name: 'volume' },
	'with a description and error': { description: 'Applies to alerts.', error: 'Too loud.' },
	'with a consumer aria-labelledby': { 'aria-labelledby': 'device' },
	'with a consumer aria-describedby': {
		description: 'Applies to alerts.',
		error: 'Too loud.',
		'aria-describedby': 'quiet'
	},
	'with a consumer id': { id: 'volume' },
	'as two instances': { copies: 2 }
};

describe('Slider hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('slider').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('moves with the keyboard after hydrating', async () => {
		await hydrateFixture({ value: 30, name: 'volume', withValueText: true });
		const slider = page.getByRole('slider', { name: 'Volume' });

		await focusByTab(slider);
		await userEvent.keyboard('{ArrowRight}');

		await expect.element(slider).toHaveAttribute('aria-valuenow', '31');
		await expect.element(slider).toHaveAttribute('aria-valuetext', '31%');
	});
});

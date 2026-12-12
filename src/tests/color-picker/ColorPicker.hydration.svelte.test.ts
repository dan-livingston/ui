import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ColorPickerFixture from '../fixtures/ColorPickerFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ColorPickerFixture>;

const fixturePath = new URL('../fixtures/ColorPickerFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(ColorPickerFixture, fixturePath, props);

const states: Record<string, FixtureProps> = {
	'with a value': { value: '#3366cc' },
	'with no value': {},
	'with a short capitalized value': { value: '#F0A' },
	'in a form': { value: '#3366cc', name: 'accent', form: 'theme' },
	disabled: { disabled: true, name: 'accent' },
	'with a description, error and consumer aria-describedby': {
		description: 'Used for links.',
		error: 'Too light.',
		'aria-describedby': 'brand'
	},
	'with a consumer aria-labelledby': { 'aria-labelledby': 'theme' },
	'as two instances': { copies: 2 }
};

describe('ColorPicker hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('group').all()).toHaveLength((props.copies as number | undefined) ?? 1);
			expectAdopted(hydrated);
		}
	);

	it('moves with the keyboard after hydrating', async () => {
		const { form } = await hydrateFixture({ value: '#3366cc', name: 'accent' });
		const area = page.getByRole('slider', { name: 'Saturation and brightness' });

		await focusByTab(area);
		await userEvent.keyboard('{ArrowUp}');

		await expect.element(area).toHaveAttribute('aria-valuetext', 'Saturation 75%, brightness 81%');
		expect(new FormData(form).get('accent')).toBe('#3467cf');
	});
});

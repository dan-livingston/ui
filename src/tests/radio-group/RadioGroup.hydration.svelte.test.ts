import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import RadioGroupFixture from '../fixtures/RadioGroupFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { describedFruits, fruits } from '../fixtures/fruits.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof RadioGroupFixture>;

const fixturePath = new URL('../fixtures/RadioGroupFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Fruit', options: fruits, name: 'fruit' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(RadioGroupFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a checked value': { value: 'apricot' },
	'laid out horizontally': { orientation: 'horizontal' },
	'with a description and error': { description: 'Pick one', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick one',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'when required': { required: true, value: 'apple' },
	'when required and empty': { required: true },
	'tied to a named form': { form: 'order', required: true },
	'when disabled': { disabled: true, required: true, value: 'apple' },
	'with an option snippet': { withOption: true },
	'with an option description': {
		options: describedFruits
	},
	'with a consumer id': { id: 'fruit-group' },
	'with a consumer aria-labelledby': { 'aria-labelledby': 'season' },
	'with other attributes': { title: 'Pick', 'data-test': 'fruit' },
	'as two instances': {
		copies: 2,
		options: describedFruits,
		description: 'Pick one',
		error: 'Required'
	}
};

describe('RadioGroup hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('radiogroup').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits the radio checked after hydrating, and meets required', async () => {
		const { form } = await hydrateFixture({ required: true });
		expect(form.checkValidity()).toBe(false);

		await userEvent.click(page.getByRole('radio', { name: 'Apricot' }));

		await expect.poll(() => new FormData(form).get('fruit')).toBe('apricot');
		expect(form.checkValidity()).toBe(true);
	});

	it('moves and checks with the arrows after hydrating', async () => {
		const { form } = await hydrateFixture({ value: 'apple' });
		await focusByTab(page.getByRole('radio', { name: 'Apple' }));

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(page.getByRole('radio', { name: 'Apricot' })).toHaveFocus();
		await expect.poll(() => new FormData(form).get('fruit')).toBe('apricot');
	});
});

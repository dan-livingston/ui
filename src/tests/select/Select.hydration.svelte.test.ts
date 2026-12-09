import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import SelectFixture from '../fixtures/SelectFixture.svelte';
import { fruits } from '../fixtures/fruits.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof SelectFixture>;

const fixturePath = new URL('../fixtures/SelectFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Fruit', options: fruits, name: 'fruit' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(SelectFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a placeholder': { placeholder: 'Choose a fruit' },
	'with a selected value': { value: 'apricot' },
	'with a description and error': { description: 'Pick one', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick one',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'when required': { required: true, value: 'apple' },
	'tied to a named form': { form: 'order', required: true },
	'when disabled': { disabled: true, required: true },
	'with an option snippet': { withOption: true },
	'with a consumer id': { id: 'fruit-button' },
	'with other attributes': { title: 'Pick', 'data-test': 'fruit' },
	'as two instances': { copies: 2, description: 'Pick one', error: 'Required' }
};

describe('Select hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('combobox').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('keeps the label and listbox connected to the button', async () => {
		await hydrateFixture();

		const button = page.getByRole('combobox', { name: 'Fruit' });
		const listbox = page.getByRole('listbox', { name: 'Fruit', includeHidden: true });
		await expect.element(button).toHaveAttribute('aria-controls', listbox.element().id);
	});

	it('submits the option chosen after hydrating, and meets required', async () => {
		const { form } = await hydrateFixture({ required: true });
		expect(form.checkValidity()).toBe(false);

		await userEvent.click(page.getByRole('combobox', { name: 'Fruit' }));
		await userEvent.click(page.getByRole('option', { name: 'Apricot' }));

		await expect.poll(() => new FormData(form).get('fruit')).toBe('apricot');
		expect(form.checkValidity()).toBe(true);
	});
});

import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ComboboxFixture from '../fixtures/ComboboxFixture.svelte';
import { fruits } from '../fixtures/fruits.js';
import { pickOption } from '../fixtures/pick-option.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ComboboxFixture>;

const fixturePath = new URL('../fixtures/ComboboxFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Fruit', options: fruits, name: 'fruit' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(ComboboxFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a selected value': { value: ['apricot'] },
	'with a description and error': { description: 'Pick one', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick one',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'when required': { required: true },
	'tied to a named form': { form: 'order' },
	'when disabled': { disabled: true },
	'with an option snippet': { withOption: true },
	'with an empty snippet and no options': { withEmpty: true, options: [] },
	'with a consumer id': { id: 'fruit-input' },
	'with other attributes': { spellcheck: false, 'data-test': 'fruit' },
	'with several values selected': {
		multiple: true,
		value: ['apple', 'blueberry'],
		withRemoveButtons: true
	},
	'when multiple with nothing selected': { multiple: true },
	'when multiple and disabled': {
		multiple: true,
		value: ['apple', 'blueberry'],
		withRemoveButtons: true,
		disabled: true
	},
	'when multiple and required': { multiple: true, required: true },
	'as two instances': { copies: 2, description: 'Pick one', error: 'Required' }
};

describe('Combobox hydration', () => {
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

	it('keeps the label and listbox connected to the input', async () => {
		await hydrateFixture();

		const input = page.getByRole('combobox', { name: 'Fruit' });
		const listbox = page.getByRole('listbox', { name: 'Fruit', includeHidden: true });
		await expect.element(input).toHaveAttribute('aria-controls', listbox.element().id);
	});

	it('submits the option chosen after hydrating', async () => {
		const { form } = await hydrateFixture();

		await userEvent.click(page.getByRole('combobox', { name: 'Fruit' }));
		await userEvent.click(page.getByRole('option', { name: 'Apricot' }));

		await expect.poll(() => new FormData(form).get('fruit')).toBe('apricot');
	});

	it('submits the options picked in a multiple combobox after hydrating', async () => {
		const { form } = await hydrateFixture({ multiple: true, value: ['apple'] });

		await pickOption(page.getByRole('combobox', { name: 'Fruit' }), 'Blueberry');

		await expect.poll(() => new FormData(form).getAll('fruit')).toEqual(['apple', 'blueberry']);
	});
});

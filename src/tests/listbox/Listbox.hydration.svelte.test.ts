import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import ListboxFixture from '../fixtures/ListboxFixture.svelte';
import { fruits } from '../fixtures/fruits.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof ListboxFixture>;

const fixturePath = new URL('../fixtures/ListboxFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Fruit', options: fruits, name: 'fruit' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(ListboxFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a selected value': { value: ['apricot'] },
	'as a multiple listbox': { multiple: true, value: ['blueberry', 'apple'] },
	'as an empty multiple listbox': { multiple: true },
	'with a description and error': { description: 'Pick one', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick one',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'when required': { required: true, value: ['apple'] },
	'when required and empty': { required: true, multiple: true },
	'tied to a named form': { form: 'order', required: true },
	'when disabled': { disabled: true, required: true, value: ['apple'] },
	'with an option snippet': { withOption: true },
	'with a consumer id': { id: 'fruit-list' },
	'with a consumer aria-labelledby': { 'aria-labelledby': 'season' },
	'with other attributes': { title: 'Pick', 'data-test': 'fruit' },
	'as two instances': { copies: 2, description: 'Pick one', error: 'Required' }
};

describe('Listbox hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('listbox').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits the option chosen after hydrating, and meets required', async () => {
		const { form } = await hydrateFixture({ required: true });
		expect(form.checkValidity()).toBe(false);

		await userEvent.click(page.getByRole('option', { name: 'Apricot' }));

		await expect.poll(() => new FormData(form).get('fruit')).toBe('apricot');
		expect(form.checkValidity()).toBe(true);
	});

	it('submits each option a multiple listbox selects after hydrating', async () => {
		const { form } = await hydrateFixture({ multiple: true, value: ['apple'] });

		await userEvent.click(page.getByRole('option', { name: 'Blueberry' }));

		await expect.poll(() => new FormData(form).getAll('fruit')).toEqual(['apple', 'blueberry']);
	});
});

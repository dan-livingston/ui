import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import NumberFieldFixture from '../fixtures/NumberFieldFixture.svelte';
import { focusByTab } from '../fixtures/focus.js';
import { formEntries } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof NumberFieldFixture>;

const fixturePath = new URL('../fixtures/NumberFieldFixture.svelte', import.meta.url).pathname;

const hydrateFixture = (props: FixtureProps) =>
	hydrateFromServer(NumberFieldFixture, fixturePath, props);

const labels = { decrementLabel: 'Fewer', incrementLabel: 'More' };

const states: Record<string, FixtureProps> = {
	empty: {},
	'with a value in a range': { value: 4, min: 1, max: 9 },
	'with a value outside its range': { value: 50, min: 1, max: 9 },
	'with a step': { min: 0, max: 10, step: 3 },
	'with a computed decimal inputmode': { min: 0 },
	'with an inputmode': { inputmode: 'decimal' },
	'with buttons': { ...labels, value: 4 },
	'with one button': { incrementLabel: 'More', value: 4 },
	'with a button at its max': { ...labels, value: 9, min: 1, max: 9 },
	'with a button at its min': { ...labels, value: 1, min: 1, max: 9 },
	'in a form': { value: 4, name: 'quantity', form: 'order' },
	'named, while empty': { name: 'quantity' },
	disabled: { ...labels, value: 4, disabled: true, name: 'quantity' },
	'read-only': { ...labels, value: 4, readonly: true },
	required: { required: true },
	'with a description and error': {
		description: 'Up to nine per order.',
		error: 'Enter a quantity.',
		'aria-describedby': 'stock'
	},
	'with a consumer id': { id: 'quantity', ...labels },
	'as two instances': { copies: 2 }
};

describe('NumberField hydration', () => {
	warmUpServerRender(fixturePath);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, props) => {
			const hydrated = await hydrateFixture(props);

			expect(page.getByRole('spinbutton').all()).toHaveLength(
				(props.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('steps with the keyboard and the buttons after hydrating', async () => {
		const { form } = await hydrateFixture({ ...labels, value: 4, name: 'quantity' });
		const quantity = page.getByRole('spinbutton', { name: 'Quantity' });

		await focusByTab(quantity);
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(quantity).toHaveValue('5');
		await userEvent.click(page.getByRole('button', { name: 'More' }));

		await expect.element(quantity).toHaveValue('6');
		await expect.element(quantity).toHaveAttribute('aria-valuenow', '6');
		expect(formEntries(form)).toEqual([['quantity', '6']]);
	});
});

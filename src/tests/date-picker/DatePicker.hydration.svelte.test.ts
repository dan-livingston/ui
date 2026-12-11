import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { date } from '../fixtures/calendar-dates.js';
import DatePickerFixture from '../fixtures/DatePickerFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof DatePickerFixture>;

const fixturePath = new URL('../fixtures/DatePickerFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Due date', name: 'due' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(DatePickerFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a value': { value: '2026-03-12' },
	'with the button named after the value': { value: '2026-03-12', withChangeLabel: true },
	'in another locale': { value: '2026-03-12', locale: 'de' },
	'in a locale with digits of its own': { value: '2026-03-12', locale: 'ar-EG' },
	'with a description and error': { description: 'Pick one', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick one',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'when required': { required: true },
	'tied to a named form': { form: 'invoice' },
	'when disabled': { disabled: true, value: '2026-03-12' },
	'with a consumer id': { id: 'due-input' },
	'with other attributes': { placeholder: 'MM/DD/YYYY', 'data-test': 'due' },
	'as two instances': { copies: 2, description: 'Pick one', error: 'Required' }
};

describe('DatePicker hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('textbox').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits a date chosen from the calendar after hydrating', async () => {
		const { form } = await hydrateFixture({ value: '2026-03-12' });

		await userEvent.click(page.getByRole('button', { name: 'Choose date' }));
		await userEvent.click(date('2026-03-20'));

		await expect.poll(() => new FormData(form).get('due')).toBe('2026-03-20');
		await expect.element(page.getByRole('textbox', { name: 'Due date' })).toHaveValue('03/20/2026');
	});

	it('takes a typed date after hydrating', async () => {
		const { form } = await hydrateFixture();

		await page.getByRole('textbox', { name: 'Due date' }).fill('3/5/2026');
		await userEvent.tab();

		expect(new FormData(form).get('due')).toBe('2026-03-05');
	});
});

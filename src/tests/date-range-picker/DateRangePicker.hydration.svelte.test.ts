import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { date } from '../fixtures/calendar-dates.js';
import DateRangePickerFixture from '../fixtures/DateRangePickerFixture.svelte';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof DateRangePickerFixture>;

const fixturePath = new URL('../fixtures/DateRangePickerFixture.svelte', import.meta.url).pathname;

const baseProps: FixtureProps = { label: 'Stay', startName: 'check-in', endName: 'check-out' };

const march = { start: '2026-03-12', end: '2026-03-15' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(DateRangePickerFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a value': { value: march },
	'with only a start': { value: { start: '2026-03-12' } },
	'with the button named after the value': { value: march, withChangeLabel: true },
	'in another locale': { value: march, locale: 'de' },
	'in a locale with digits of its own': { value: march, locale: 'ar-EG' },
	'with a description and error': { description: 'Pick two', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick two',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'with a consumer aria-labelledby': { 'aria-labelledby': 'trip' },
	'when required': { required: true },
	'tied to a named form': { form: 'booking' },
	'when disabled': { disabled: true, value: march },
	'with other attributes': { title: 'Your stay', 'data-test': 'stay' },
	'as two instances': { copies: 2, description: 'Pick two', error: 'Required' }
};

describe('DateRangePicker hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('group').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits a range chosen from the calendar after hydrating', async () => {
		const { form } = await hydrateFixture({ value: march });

		await userEvent.click(page.getByRole('button', { name: 'Choose dates' }));
		await userEvent.click(date('2026-03-20'));
		await userEvent.click(date('2026-03-22'));

		await expect
			.poll(() => [...new FormData(form)])
			.toEqual([
				['check-in', '2026-03-20'],
				['check-out', '2026-03-22']
			]);
		await expect
			.element(page.getByRole('textbox', { name: 'Check-out' }))
			.toHaveValue('03/22/2026');
	});

	it('takes a typed date after hydrating', async () => {
		const { form } = await hydrateFixture();

		await page.getByRole('textbox', { name: 'Check-in' }).fill('3/5/2026');
		await userEvent.tab();

		expect(new FormData(form).get('check-in')).toBe('2026-03-05');
	});
});

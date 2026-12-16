import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import RangeCalendarFixture from '../fixtures/RangeCalendarFixture.svelte';
import { date } from '../fixtures/calendar-dates.js';
import { formEntries } from '../fixtures/form.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof RangeCalendarFixture>;

const fixturePath = new URL('../fixtures/RangeCalendarFixture.svelte', import.meta.url).pathname;

// A month far from today, so that no date in it is marked as today once mounted.
const baseProps: FixtureProps = {
	label: 'Stay',
	startLabel: 'Check-in',
	endLabel: 'Check-out',
	month: '2000-03',
	startName: 'from',
	endName: 'to'
};

const march = { start: '2000-03-12', end: '2000-03-15' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(RangeCalendarFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a range': { value: march },
	'with one date': { value: { end: '2000-03-15' } },
	'with only an end and no month': { month: undefined, value: { end: '2001-07-04' } },
	'with a range and no month': { month: undefined, value: { start: '2001-07-04' } },
	'with an end prompt': { endPrompt: 'Now choose the check-out date' },
	'in another locale, from another week start': { locale: 'ar-EG', firstDayOfWeek: 6 },
	'in French, from Monday': { locale: 'fr', firstDayOfWeek: 1 },
	'with min and max': { min: '2000-03-10', max: '2000-03-20' },
	'with year buttons': { previousYearLabel: 'Previous year', nextYearLabel: 'Next year' },
	'when required with one date': { required: true, value: { start: '2000-03-12' } },
	'with a description and error': { description: 'Pick two', error: 'Required' },
	'when required': { required: true, value: march },
	'when required and empty': { required: true },
	'tied to a named form': { form: 'booking', required: true },
	'when disabled': { disabled: true, required: true, value: march },
	'with other attributes': {
		class: 'wide',
		style: 'width: 30rem',
		title: 'Pick',
		'data-test': 'stay'
	},
	'as two instances': { copies: 2, value: march, description: 'Pick two' }
};

describe('RangeCalendar hydration', () => {
	warmUpServerRender(fixturePath, baseProps);

	it.each(Object.entries(states))(
		'adopts the server-rendered DOM %s without a mismatch',
		async (_, overrides) => {
			const hydrated = await hydrateFixture(overrides);

			expect(page.getByRole('grid').all()).toHaveLength(
				(overrides.copies as number | undefined) ?? 1
			);
			expectAdopted(hydrated);
		}
	);

	it('submits the range chosen after hydrating, and meets required', async () => {
		const { form } = await hydrateFixture({ required: true });
		expect(form.checkValidity()).toBe(false);

		await userEvent.click(date('2000-03-12'));
		expect(form.checkValidity()).toBe(false);
		await userEvent.click(date('2000-03-15'));

		await expect
			.poll(() => formEntries(form))
			.toEqual([
				['from', '2000-03-12'],
				['to', '2000-03-15']
			]);
		expect(form.checkValidity()).toBe(true);
	});
});

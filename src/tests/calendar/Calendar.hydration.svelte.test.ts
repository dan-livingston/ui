import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import CalendarFixture from '../fixtures/CalendarFixture.svelte';
import { tabTo } from '../fixtures/focus.js';
import { expectAdopted, hydrateFromServer, warmUpServerRender } from '../fixtures/hydration.js';

type FixtureProps = ComponentProps<typeof CalendarFixture>;

const fixturePath = new URL('../fixtures/CalendarFixture.svelte', import.meta.url).pathname;

// A month far from today, so that no date in it is marked as today once mounted.
const baseProps: FixtureProps = { label: 'Due date', month: '2000-03', name: 'due' };

const hydrateFixture = (overrides: Partial<FixtureProps> = {}) =>
	hydrateFromServer(CalendarFixture, fixturePath, { ...baseProps, ...overrides });

const states: Record<string, Partial<FixtureProps>> = {
	'without a value': {},
	'with a value': { value: '2000-03-12' },
	'with a value and no month': { month: undefined, value: '2001-07-04' },
	'in another locale, from another week start': { locale: 'ar-EG', firstDayOfWeek: 6 },
	'with min and max': { min: '2000-03-10', max: '2000-03-20' },
	'with year buttons': { previousYearLabel: 'Previous year', nextYearLabel: 'Next year' },
	'with a description and error': { description: 'Pick one', error: 'Required' },
	'with a consumer aria-describedby': {
		description: 'Pick one',
		error: 'Required',
		'aria-describedby': 'hint'
	},
	'when required': { required: true, value: '2000-03-12' },
	'when required and empty': { required: true },
	'tied to a named form': { form: 'invoice', required: true },
	'when disabled': { disabled: true, required: true, value: '2000-03-12' },
	'with a consumer id': { id: 'due-grid' },
	'with a consumer aria-labelledby': { 'aria-labelledby': 'when' },
	'with other attributes': { title: 'Pick', 'data-test': 'due' },
	'as two instances': { copies: 2, description: 'Pick one', error: 'Required' }
};

describe('Calendar hydration', () => {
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

	// The server can't know today, so the browser marks it, and puts the tab stop there, once
	// mounted; the component tests assert both.
	it('adopts the server-rendered DOM of the current month, without a month or value', async () => {
		const hydrated = await hydrateFixture({ month: undefined });

		expectAdopted(hydrated, { except: ['aria-current', 'tabindex'] });
		const marked = page
			.getByRole('gridcell')
			.elements()
			.filter((cell) => cell.ariaCurrent);
		expect(marked).toHaveLength(1);
	});

	it('submits the date chosen after hydrating, and meets required', async () => {
		const { form } = await hydrateFixture({ required: true });
		expect(form.checkValidity()).toBe(false);

		await userEvent.click(page.getByRole('gridcell', { name: 'Sunday, March 12, 2000' }));

		await expect.poll(() => new FormData(form).get('due')).toBe('2000-03-12');
		expect(form.checkValidity()).toBe(true);
	});

	it('moves between months from the keyboard after hydrating', async () => {
		await hydrateFixture({ value: '2000-03-31' });
		const grid = page.getByRole('grid');
		await tabTo(page.getByRole('gridcell', { name: 'Friday, March 31, 2000' }));

		await userEvent.keyboard('{ArrowRight}');

		await expect
			.element(page.getByRole('gridcell', { name: 'Saturday, April 1, 2000' }))
			.toHaveFocus();
		await expect.element(grid).toHaveAccessibleName('Due date April 2000');
	});
});

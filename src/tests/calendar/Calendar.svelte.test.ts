import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Calendar, type CalendarProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { setClock } from '../fixtures/clock.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab, tabTo } from '../fixtures/focus.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	formEntries,
	formOnPage,
	requiredMessage
} from '../fixtures/form.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { rect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

type Props = Partial<ComponentProps<typeof Calendar>>;

const required = {
	label: 'Due date',
	previousMonthLabel: 'Previous month',
	nextMonthLabel: 'Next month'
};

async function setup(props: Props = {}) {
	const onchange = vi.fn();
	const result = await render(Calendar, { ...required, month: '2026-03', onchange, ...props });
	const grid = page.getByRole('grid');
	return { ...result, grid, onchange };
}

/** A calendar with focus on its tab stop, reached by Tab as a keyboard user would. */
async function setupFocused(props: Props & { focused: string }) {
	const { focused, ...rest } = props;
	const result = await setup(rest);
	await tabTo(date(focused));
	return result;
}

const english = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });

/** The cell of the `YYYY-MM-DD` date, found by its full English name. */
const date = (iso: string) =>
	page.getByRole('gridcell', { name: english.format(new Date(`${iso}T00:00Z`)), exact: true });

const previousButton = () => page.getByRole('button', { name: 'Previous month' });
const nextButton = () => page.getByRole('button', { name: 'Next month' });

/** The dates marked selected, as their full names. */
const selectedDates = () =>
	page
		.getByRole('gridcell', { selected: true })
		.all()
		.map((cell) => cell.element().getAttribute('aria-label'));

/** Sets the clock to noon local time on the `YYYY-MM-DD` date until the current test finishes. */
function today(date: string) {
	setClock(new Date(`${date}T12:00`));
}

describe('Calendar', () => {
	it('shows the month in a grid named by its label and the month, with each date named in full', async () => {
		const { grid } = await setup();

		await expect.element(grid).toHaveAccessibleName('Due date March 2026');
		await expect.element(page.getByText('March 2026')).toBeVisible();
		await expect.element(date('2026-03-01')).toHaveTextContent('1');
		await expect.element(date('2026-03-31')).toHaveTextContent('31');
		await expect.element(date('2026-04-01')).not.toBeInTheDocument();
		await expect.element(date('2026-02-28')).not.toBeInTheDocument();
	});

	it('lays the dates out in weeks under the days they fall on', async () => {
		await setup();

		const headers = page.getByRole('columnheader').all();
		expect(headers.map((header) => header.element().textContent.trim())).toEqual([
			'Sun',
			'Mon',
			'Tue',
			'Wed',
			'Thu',
			'Fri',
			'Sat'
		]);
		expect(headers[0].element()).toHaveAttribute('abbr', 'Sunday');
		// March 2026 starts on a Sunday and ends on a Tuesday, in its fifth week.
		const rows = page.getByRole('row').all();
		expect(rows).toHaveLength(6);
		expect(rows[1].getByRole('gridcell').first().element()).toBe(date('2026-03-01').element());
		const lastWeek = rows[5].getByRole('gridcell').all();
		expect(lastWeek).toHaveLength(7);
		expect(lastWeek[2].element()).toBe(date('2026-03-31').element());
		expect(lastWeek[3].element()).toHaveTextContent('');
	});

	it('marks the selected date, and only it', async () => {
		await setup({ value: '2026-03-15' });

		expect(selectedDates()).toEqual(['Sunday, March 15, 2026']);
		// As in the APG example, so screen readers don't announce every other date as not selected.
		await expect.element(date('2026-03-14')).not.toHaveAttribute('aria-selected');
	});

	it('shows the month of its value without a month', async () => {
		const { grid } = await setup({ month: undefined, value: '2025-07-04' });

		await expect.element(grid).toHaveAccessibleName('Due date July 2025');
		expect(selectedDates()).toEqual(['Friday, July 4, 2025']);
	});

	it('shows the current month, marking today, without a month or value', async () => {
		today('2027-08-18');
		const { grid } = await setup({ month: undefined });

		await expect.element(grid).toHaveAccessibleName('Due date August 2027');
		await expect.element(date('2027-08-18')).toHaveAttribute('aria-current', 'date');
		expect(
			page
				.getByRole('gridcell')
				.elements()
				.filter((cell) => cell.ariaCurrent)
		).toHaveLength(1);
	});

	it('writes the month it shows back through bind:month', async () => {
		let month = '2026-03';
		await render(Calendar, {
			...required,
			get month() {
				return month;
			},
			set month(next) {
				month = next!;
			}
		});

		await nextButton().click();

		expect(month).toBe('2026-04');
	});

	it('shows a month set by the parent', async () => {
		const { grid, rerender } = await setup();

		await rerender({ month: '2026-07' });

		await expect.element(grid).toHaveAccessibleName('Due date July 2026');
		await expect.element(date('2026-07-01')).toBeInTheDocument();
	});

	it('writes the selected date back through bind:value', async () => {
		let value: string | undefined = '2026-03-02';
		await render(Calendar, {
			...required,
			month: '2026-03',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await date('2026-03-20').click();

		expect(value).toBe('2026-03-20');
	});

	it('shows a value set by the parent', async () => {
		const { rerender } = await setup({ value: '2026-03-02' });

		await rerender({ value: '2026-03-09' });

		expect(selectedDates()).toEqual(['Monday, March 9, 2026']);
	});

	it('names months and days in its locale, starting weeks on the day given', async () => {
		const { grid } = await setup({ locale: 'fr', firstDayOfWeek: 1 });

		await expect.element(grid).toHaveAccessibleName('Due date mars 2026');
		const headers = page.getByRole('columnheader').all();
		expect(headers[0].element()).toHaveAttribute('abbr', 'lundi');
		expect(headers[6].element()).toHaveAttribute('abbr', 'dimanche');
		const firstWeek = page.getByRole('row').all()[1].getByRole('gridcell').all();
		expect(firstWeek[6].element()).toHaveAttribute('aria-label', 'dimanche 1 mars 2026');
	});

	it("writes each day in its locale's digits", async () => {
		await setup({ locale: 'ar-EG' });

		const arabic = new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeZone: 'UTC' });
		const name = arabic.format(new Date('2026-03-09T00:00Z'));

		await expect.element(page.getByRole('gridcell', { name, exact: true })).toHaveTextContent('٩');
	});

	describe('selecting', () => {
		it('selects a clicked date, focusing it', async () => {
			const { onchange } = await setup({ value: '2026-03-02' });

			await date('2026-03-18').click();

			expect(selectedDates()).toEqual(['Wednesday, March 18, 2026']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-18');
			await expect.element(date('2026-03-18')).toHaveFocus();
		});

		it.each([
			['Enter', '{Enter}'],
			['Space', '[Space]']
		])('selects the focused date with %s', async (_, keys) => {
			const { onchange } = await setupFocused({ focused: '2026-03-01' });

			await userEvent.keyboard(`{ArrowRight}${keys}`);

			expect(selectedDates()).toEqual(['Monday, March 2, 2026']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-02');
		});

		it('moves focus without changing the selection', async () => {
			const { onchange } = await setupFocused({ value: '2026-03-10', focused: '2026-03-10' });

			await userEvent.keyboard('{ArrowRight}{ArrowDown}{PageDown}');

			expect(onchange).not.toHaveBeenCalled();
			await expect.element(date('2026-04-18')).toHaveFocus();
		});

		it('does not fire onchange when reselecting the current value', async () => {
			const { onchange } = await setup({ value: '2026-03-10' });

			await date('2026-03-10').click();

			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('focus', () => {
		it('is one tab stop, on the selected date', async () => {
			await setupFocused({ value: '2026-03-12', focused: '2026-03-12' });
			addToBody('<button type="button">After</button>');

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			const tabStops = page
				.getByRole('gridcell')
				.elements()
				.filter((cell) => cell.tabIndex === 0);
			expect(tabStops).toEqual([date('2026-03-12').element()]);
		});

		it('puts its tab stop on the first day without a date selected in the month', async () => {
			await setupFocused({ value: '2026-05-12', focused: '2026-03-01' });
		});

		it('puts its tab stop on today, without a date selected in the month', async () => {
			today('2026-03-18');
			await setupFocused({ value: '2026-05-12', focused: '2026-03-18' });
		});

		it.each<[string, { value?: string; today?: string }]>([
			['the selected date', { value: '2026-03-05' }],
			['today', { today: '2026-03-05' }]
		])('puts its tab stop on the earliest date it allows, not %s before it', async (_, dates) => {
			if (dates.today) today(dates.today);
			await setupFocused({ value: dates.value, min: '2026-03-10', focused: '2026-03-10' });
		});

		it.each([
			['after max', { max: '2026-02-20' }],
			['before min', { min: '2026-04-20' }]
		])('keeps a tab stop on the first day of a month wholly %s', async (_, range) => {
			await setupFocused({ ...range, focused: '2026-03-01' });
		});

		it('comes back to a date focus was on without selecting it', async () => {
			await setup({ min: '2026-03-10' });
			addToBody('<button type="button">After</button>');
			// Playwright waits for a disabled cell to be enabled before clicking.
			await date('2026-03-05').click({ force: true });
			await expect.element(date('2026-03-05')).toHaveFocus();
			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();

			await userEvent.tab({ shift: true });

			await expect.element(date('2026-03-05')).toHaveFocus();
		});

		it('puts its tab stop on the earliest date it allows, in the month min falls in', async () => {
			await setupFocused({ min: '2026-03-10', focused: '2026-03-10' });
		});

		it('comes back to the date focus was last on', async () => {
			await setupFocused({ value: '2026-03-12', focused: '2026-03-12' });
			addToBody('<button type="button">After</button>');
			await userEvent.keyboard('{ArrowDown}');
			await userEvent.tab();

			await userEvent.tab({ shift: true });

			await expect.element(date('2026-03-19')).toHaveFocus();
		});

		it('moves a day along the week and a week up or down with the arrow keys', async () => {
			await setupFocused({ value: '2026-03-11', focused: '2026-03-11' });

			await userEvent.keyboard('{ArrowRight}');
			await expect.element(date('2026-03-12')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(date('2026-03-19')).toHaveFocus();
			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(date('2026-03-18')).toHaveFocus();
			await userEvent.keyboard('{ArrowUp}');
			await expect.element(date('2026-03-11')).toHaveFocus();
		});

		it('moves into the next and previous month past either end', async () => {
			const { grid } = await setupFocused({ value: '2026-03-31', focused: '2026-03-31' });

			await userEvent.keyboard('{ArrowRight}');
			await expect.element(date('2026-04-01')).toHaveFocus();
			await expect.element(grid).toHaveAccessibleName('Due date April 2026');

			await userEvent.keyboard('{ArrowUp}');
			await expect.element(date('2026-03-25')).toHaveFocus();
			await expect.element(grid).toHaveAccessibleName('Due date March 2026');
		});

		it('moves to the start and end of the week with Home and End', async () => {
			await setupFocused({ value: '2026-03-11', focused: '2026-03-11', firstDayOfWeek: 1 });

			await userEvent.keyboard('{Home}');
			await expect.element(date('2026-03-09')).toHaveFocus();
			await userEvent.keyboard('{End}');
			await expect.element(date('2026-03-15')).toHaveFocus();
		});

		it('stops Home and End at the ends of the month, whose neighbours it leaves blank', async () => {
			// With weeks from Monday, Sunday March 1st ends a week that starts in February, and
			// Monday March 30th starts one that ends in April.
			const { grid } = await setupFocused({ focused: '2026-03-01', firstDayOfWeek: 1 });

			await userEvent.keyboard('{Home}');
			await expect.element(date('2026-03-01')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}{End}');
			await expect.element(date('2026-03-31')).toHaveFocus();
			await expect.element(grid).toHaveAccessibleName('Due date March 2026');
		});

		it('moves a month with Page Down and Page Up, and a year with Shift', async () => {
			const { grid } = await setupFocused({ value: '2026-03-31', focused: '2026-03-31' });

			await userEvent.keyboard('{PageDown}');
			await expect.element(date('2026-04-30')).toHaveFocus();
			await userEvent.keyboard('{PageUp}');
			await expect.element(date('2026-03-30')).toHaveFocus();
			await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
			await expect.element(date('2027-03-30')).toHaveFocus();
			await expect.element(grid).toHaveAccessibleName('Due date March 2027');
			await userEvent.keyboard('{Shift>}{PageUp}{PageUp}{/Shift}');
			await expect.element(date('2025-03-30')).toHaveFocus();
		});

		it('swaps Left and Right in right-to-left text', async () => {
			rightToLeftPage();
			await setupFocused({ value: '2026-03-11', focused: '2026-03-11' });

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(date('2026-03-12')).toHaveFocus();
			await userEvent.keyboard('{ArrowRight}{ArrowRight}');
			await expect.element(date('2026-03-10')).toHaveFocus();
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const target = addToBody('<div style="padding: 300px"></div>') as HTMLElement;
			await render(Calendar, { target, props: { ...required, month: '2026-03' } });
			const position = scrolledPage();
			await tabTo(date('2026-03-01'));
			const before = position();

			await userEvent.keyboard(
				'{ArrowDown}{ArrowRight}{ArrowUp}{ArrowLeft}{End}{Home}{PageDown}{PageUp}[Space]'
			);

			expect(position()).toEqual(before);
		});

		// Alt+Down scrolls the page in Chromium only, and Control+Down in Firefox only. Meta+Down
		// scrolls only on macOS, Control+Page Down switches the browser's tab, and Control+Enter has
		// no default at all on a cell, so the test checks the default rather than its effect.
		it.each([
			['Alt+ArrowDown', '{Alt>}{ArrowDown}{/Alt}'],
			['Control+ArrowDown', '{Control>}{ArrowDown}{/Control}'],
			['Meta+ArrowDown', '{Meta>}{ArrowDown}{/Meta}'],
			['Control+PageDown', '{Control>}{PageDown}{/Control}'],
			['Control+Enter', '{Control>}{Enter}{/Control}']
		])('leaves %s to the browser', async (_, keys) => {
			const { onchange } = await setupFocused({ focused: '2026-03-01' });
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(keys);

			expect(allowed()).toBe(true);
			await expect.element(date('2026-03-01')).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves keys it does not handle to the browser', async () => {
			await setupFocused({ focused: '2026-03-01' });
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('a');

			expect(allowed()).toBe(true);
		});
	});

	describe('years', () => {
		const years = { previousYearLabel: 'Previous year', nextYearLabel: 'Next year' };
		const previousYear = () => page.getByRole('button', { name: 'Previous year' });
		const nextYear = () => page.getByRole('button', { name: 'Next year' });

		it('renders no year buttons without their labels', async () => {
			await setup();

			expect(page.getByRole('button').elements()).toEqual([
				previousButton().element(),
				nextButton().element()
			]);
		});

		it('shows the same month a year away from its year buttons, either side of the month ones', async () => {
			const { grid } = await setup(years);
			expect(page.getByRole('button').elements()).toEqual([
				previousYear().element(),
				previousButton().element(),
				nextButton().element(),
				nextYear().element()
			]);

			await nextYear().click();
			await expect.element(grid).toHaveAccessibleName('Due date March 2027');
			await expect.element(nextYear()).toHaveFocus();
			await previousYear().click();
			await previousYear().click();
			await expect.element(grid).toHaveAccessibleName('Due date March 2025');
			await expect.element(previousYear()).toHaveAttribute('type', 'button');
			await expect.element(nextYear()).toHaveAttribute('type', 'button');
		});

		it('disables a year button whose month lies wholly outside min and max', async () => {
			await setup({ ...years, min: '2025-03-31', max: '2027-02-28' });

			await expect.element(previousYear()).toBeEnabled();
			await expect.element(nextYear()).toBeDisabled();
		});

		it('moves focus on to the grid when a year button reaches the last year it can show', async () => {
			await setup({ ...years, min: '2025-03-10' });

			await previousYear().click();

			await expect.element(previousYear()).toBeDisabled();
			await expect.element(date('2025-03-10')).toHaveFocus();
		});

		it('disables its year buttons when disabled', async () => {
			await setup({ ...years, disabled: true });

			await expect.element(previousYear()).toBeDisabled();
			await expect.element(nextYear()).toBeDisabled();
		});
	});

	describe('months', () => {
		it('shows the next and previous month from its buttons, keeping focus on them', async () => {
			const { grid } = await setup();

			await nextButton().click();
			await expect.element(grid).toHaveAccessibleName('Due date April 2026');
			await expect.element(nextButton()).toHaveFocus();

			await previousButton().click();
			await previousButton().click();
			await expect.element(grid).toHaveAccessibleName('Due date February 2026');
			await expect.element(date('2026-02-28')).toBeInTheDocument();
		});

		it('announces the month as it changes, politely', async () => {
			await setup();

			const month = page.getByText('March 2026').element();
			expect(month).toHaveAttribute('aria-live', 'polite');
			await nextButton().click();
			expect(month).toHaveTextContent('April 2026');
		});

		it('gives its buttons the type button, so they never submit', async () => {
			await setup();

			await expect.element(previousButton()).toHaveAttribute('type', 'button');
			await expect.element(nextButton()).toHaveAttribute('type', 'button');
		});

		it('moves its tab stop to the first day of a month shown from its buttons', async () => {
			await setup({ value: '2026-03-12' });

			await nextButton().click();

			await expect.element(date('2026-04-01')).toHaveAttribute('tabindex', '0');
		});

		it('keeps the selection when showing another month, and marks it on return', async () => {
			await setup({ value: '2026-03-12' });

			await nextButton().click();
			expect(selectedDates()).toEqual([]);
			await previousButton().click();

			expect(selectedDates()).toEqual(['Thursday, March 12, 2026']);
		});
	});

	describe('min and max', () => {
		const range = { min: '2026-03-10', max: '2026-03-20' };

		it('marks the dates outside them disabled', async () => {
			await setup(range);

			await expect.element(date('2026-03-09')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(date('2026-03-21')).toHaveAttribute('aria-disabled', 'true');
			await expect.element(date('2026-03-10')).not.toHaveAttribute('aria-disabled');
			await expect.element(date('2026-03-20')).not.toHaveAttribute('aria-disabled');
		});

		it('ignores clicks and Enter on a date outside them', async () => {
			const { onchange } = await setup(range);

			// Playwright waits for a disabled cell to be enabled before clicking.
			await date('2026-03-05').click({ force: true });
			await userEvent.keyboard('{Enter}');

			expect(selectedDates()).toEqual([]);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stops focus at them', async () => {
			await setupFocused({ ...range, focused: '2026-03-10' });

			await userEvent.keyboard('{ArrowLeft}');
			await expect.element(date('2026-03-10')).toHaveFocus();
			await userEvent.keyboard('{PageDown}');
			await expect.element(date('2026-03-20')).toHaveFocus();
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(date('2026-03-20')).toHaveFocus();
		});

		it('disables the buttons for months wholly outside them', async () => {
			await setup(range);

			await expect.element(previousButton()).toBeDisabled();
			await expect.element(nextButton()).toBeDisabled();
		});

		it.each([
			['Next month', { max: '2026-04-10' }, '2026-04-01'],
			['Previous month', { min: '2026-02-10' }, '2026-02-10']
		])(
			'moves focus on to the grid when %s reaches the last month it can show',
			async (name, range, tabStop) => {
				await setup(range);
				const button = page.getByRole('button', { name });

				await button.click();

				await expect.element(button).toBeDisabled();
				await expect.element(date(tabStop)).toHaveFocus();
			}
		);

		it('keeps focus on a month button that can go further', async () => {
			await setup({ max: '2026-05-10' });

			await nextButton().click();

			await expect.element(nextButton()).toHaveFocus();
		});

		it('enables the buttons for months partly inside them', async () => {
			await setup({ min: '2026-02-28', max: '2026-04-01' });

			await expect.element(previousButton()).toBeEnabled();
			await expect.element(nextButton()).toBeEnabled();
		});
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { grid } = await setup({ disabled: true, value: '2026-03-12' });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(grid).toHaveAttribute('aria-disabled', 'true');
			for (const cell of page.getByRole('gridcell').elements()) {
				expect(cell).not.toHaveAttribute('tabindex');
			}
			await expect.element(previousButton()).toBeDisabled();
			await expect.element(nextButton()).toBeDisabled();
		});

		it('ignores clicks on its dates', async () => {
			const { onchange } = await setup({ disabled: true, value: '2026-03-12' });

			await date('2026-03-15').click({ force: true });

			expect(selectedDates()).toEqual(['Thursday, March 12, 2026']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('ignores keys that reach it, as one disabled while focused', async () => {
			const { onchange, rerender } = await setupFocused({
				value: '2026-03-12',
				focused: '2026-03-12'
			});
			await rerender({ disabled: true });

			// Whether a cell that loses its tabindex keeps focus differs between engines.
			for (const key of ['Enter', 'PageDown']) {
				date('2026-03-12')
					.element()
					.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
			}

			expect(selectedDates()).toEqual(['Thursday, March 12, 2026']);
			expect(onchange).not.toHaveBeenCalled();
			await expect.element(page.getByRole('grid')).toHaveAccessibleName('Due date March 2026');
		});

		it('fades out', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			const { grid } = await setup({ disabled: true });

			expect(getComputedStyle(grid.element().parentElement!).opacity).toBe('0.3');
		});
	});

	describe('styles', () => {
		const control = () => page.getByRole('grid').element().parentElement!;

		it('fills the selected date with --ui-color-accent', async () => {
			await setup({ value: '2026-03-12' });
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');

			expect(getComputedStyle(date('2026-03-12').element()).backgroundColor).toBe(
				'oklch(0.5 0.2 140)'
			);
		});

		it('draws the border with --ui-color-danger given an error', async () => {
			await setup({ error: 'Choose a date.' });
			const border = () => getComputedStyle(control()).borderTopColor;
			expect(border()).toBe('oklch(0.52 0.2 27)');

			overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');

			expect(border()).toBe('oklch(0.5 0.2 140)');
		});

		it('takes the dark token values in a dark color-scheme subtree', async () => {
			const { container } = await setup({ error: 'Choose a date.' });

			container.style.colorScheme = 'dark';

			expect(getComputedStyle(control()).borderTopColor).toBe('oklch(0.72 0.16 27)');
		});

		it('styles itself with the design tokens, which consumers can override', async () => {
			await setup();
			const radius = () => getComputedStyle(control()).borderTopLeftRadius;
			expect(radius()).toBe('6px');

			overrideToken('--ui-radius-md', '12px');

			expect(radius()).toBe('12px');
		});

		it('marks today with a border and the focused date with a ring', async () => {
			today('2026-03-18');
			await setupFocused({ focused: '2026-03-18' });

			const style = getComputedStyle(date('2026-03-18').element());
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopColor).not.toBe('rgba(0, 0, 0, 0)');
			expect(style.outlineStyle).toBe('solid');
		});

		it('marks the selected date with the system selection colors in forced colors mode', async () => {
			await forceColors();
			await setup({ value: '2026-03-12' });

			const style = getComputedStyle(date('2026-03-12').element());
			expect([style.backgroundColor, style.color]).toEqual(
				systemColors('SelectedItem', 'SelectedItemText')
			);
		});

		it('strikes through and fades dates outside min and max', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			await setup({ min: '2026-03-10' });

			const style = getComputedStyle(date('2026-03-09').element());
			expect(style.textDecorationLine).toBe('line-through');
			expect(style.opacity).toBe('0.3');
			expect(getComputedStyle(date('2026-03-10').element()).opacity).toBe('1');
		});

		it.each<[string, Props, boolean]>([
			['outside min', { min: '2026-03-15' }, false],
			['in a disabled calendar, under the pointer', { disabled: true }, true]
		])('keeps a selected date filled %s', async (_, props, hover) => {
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await setup({ value: '2026-03-12', ...props });
			if (hover) await userEvent.hover(date('2026-03-12'), { force: true });

			const style = getComputedStyle(date('2026-03-12').element());
			expect(style.backgroundColor).toBe('oklch(0.5 0.2 140)');
		});

		it('mirrors its layout in right-to-left text', async () => {
			rightToLeftPage();
			await setup();

			const previous = rect(previousButton().element());
			const next = rect(nextButton().element());
			expect(previous.left).toBeGreaterThan(next.left);
			expect(rect(date('2026-03-01').element()).left).toBeGreaterThan(
				rect(date('2026-03-02').element()).left
			);
			// Each arrow points away from the month, toward the side its button sits on.
			const arrow = previousButton().element().querySelector('svg')!;
			expect(getComputedStyle(arrow).scale).toBe('-1 1');
			expect(getComputedStyle(arrow.closest('.calendar')!).scale).toBe('none');
		});
	});
});

describe('Calendar attributes', () => {
	const grid = () => page.getByRole('grid').element();
	const root = () => grid().closest('.calendar');

	it('puts class and style on the root, alongside its own class', async () => {
		await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toHaveClass('calendar', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()!).width).toBe('480px');
		expect(grid()).not.toHaveClass('wide');
		expect(grid()).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()!).display).toBe('block');
	});

	it('passes other attributes to the grid only', async () => {
		await setup({ name: 'due', required: true, 'data-testid': 'due', title: 'Pick a date' });

		expect(grid()).toHaveAttribute('data-testid', 'due');
		expect(grid()).toHaveAttribute('title', 'Pick a date');
		expect(root()).not.toHaveAttribute('data-testid');
		for (const input of root()!.querySelectorAll('input')) {
			expect(input).not.toHaveAttribute('data-testid');
		}
	});

	it('binds ref to the grid', async () => {
		let ref: HTMLTableElement | null | undefined;
		await render(Calendar, {
			...required,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(grid());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<CalendarProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'table' },
			// @ts-expect-error `aria-disabled` is owned.
			{ 'aria-disabled': 'true' }
		];
		await setup(Object.assign({}, ...owned) as Partial<CalendarProps>);

		expect(grid()).toHaveAttribute('role', 'grid');
		expect(grid()).not.toHaveAttribute('aria-disabled');
	});

	it('uses a consumer id for the grid, keeping its name', async () => {
		await setup({ id: 'due-date' });

		expect(grid()).toHaveAttribute('id', 'due-date');
		await expect.element(page.getByRole('grid')).toHaveAccessibleName('Due date March 2026');
	});

	it('adds a consumer aria-labelledby after its label and month', async () => {
		addToBody('<span id="when">for the invoice</span>');
		await setup({ 'aria-labelledby': 'when' });

		await expect
			.element(page.getByRole('grid'))
			.toHaveAccessibleName('Due date March 2026 for the invoice');
	});

	it('runs a consumer onkeydown and onfocusin alongside its own', async () => {
		const onkeydown = vi.fn();
		const onfocusin = vi.fn();
		await setupFocused({ onkeydown, onfocusin, focused: '2026-03-01' });

		await userEvent.keyboard('{ArrowRight}');

		await expect.element(date('2026-03-02')).toHaveFocus();
		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ key: 'ArrowRight' })
		);
		expect(onfocusin).toHaveBeenLastCalledWith(
			expect.objectContaining({ target: date('2026-03-02').element() })
		);
	});

	it('skips its own key handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			event.preventDefault();
		});
		const { onchange } = await setupFocused({ onkeydown, focused: '2026-03-01' });

		await userEvent.keyboard('{ArrowRight}{Enter}');

		await expect.element(date('2026-03-01')).toHaveFocus();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onclick = vi.fn();
		await setup({ onclick });

		await date('2026-03-12').click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(selectedDates()).toEqual(['Thursday, March 12, 2026']);
	});
});

describe('Calendar in a form', () => {
	async function setupInForm(props: Props = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(Calendar, {
			target: form,
			props: { ...required, month: '2026-03', name: 'due', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const grid = page.getByRole('grid');
		const entries = () => formEntries(form);
		return { form, grid, onchange, onsubmit, entries, reset: clickReset, unmount };
	}

	/** Whether every date is marked invalid, or none is. */
	const datesInvalid = () => {
		const marks = page
			.getByRole('gridcell')
			.elements()
			.filter((cell) => cell.getAttribute('aria-label'))
			.map((cell) => cell.getAttribute('aria-invalid'));
		expect(new Set(marks).size).toBe(1);
		return marks[0] === 'true';
	};

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Pick a weekday.', error: 'Choose a date.' },
			'Pick a weekday. Choose a date.',
			true
		],
		['description only', { description: 'Pick a weekday.' }, 'Pick a weekday.', false],
		['error only', { error: 'Choose a date.' }, 'Choose a date.', true]
	])(
		'links the %s to the grid, marking its dates invalid with an error',
		async (_, props, text, invalid) => {
			const { grid } = await setupInForm(props);

			// ARIA allows no aria-invalid on a grid, so its dates carry it.
			await expectFieldMessages(grid, props, text, invalid, date('2026-03-01'));
			expect(datesInvalid()).toBe(invalid);
		}
	);

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="hint">Weekdays only.</p>');
		const { grid } = await setupInForm({
			description: 'Pick one.',
			error: 'Choose a date.',
			'aria-describedby': 'hint'
		});

		await expect
			.element(grid)
			.toHaveAccessibleDescription('Pick one. Choose a date. Weekdays only.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { grid } = await setupInForm();

		await expect.element(grid).not.toHaveAttribute('aria-describedby');
		expect(datesInvalid()).toBe(false);
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, grid and error in that order', async () => {
		const { grid } = await setupInForm({ description: 'Pick one.', error: 'Choose a date.' });

		expectInDocumentOrder(
			page.getByText('Due date', { exact: true }),
			page.getByText('Pick one.'),
			grid,
			page.getByText('Choose a date.')
		);
	});

	it('submits its value under its name', async () => {
		const { entries } = await setupInForm({ value: '2026-03-12' });

		expect(entries()).toEqual([['due', '2026-03-12']]);
	});

	it('submits the newly selected date', async () => {
		const { entries } = await setupInForm({ value: '2026-03-12' });

		await date('2026-03-20').click();

		await expect.poll(entries).toEqual([['due', '2026-03-20']]);
	});

	it('submits an empty string without a value', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['due', '']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: '2026-03-12', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('marks every date required when required, as the grid can carry no aria-required', async () => {
		await setupInForm({ required: true });

		const dates = page
			.getByRole('gridcell')
			.elements()
			.filter((cell) => cell.ariaLabel);
		expect(dates).toHaveLength(31);
		for (const cell of dates) expect(cell).toHaveAttribute('aria-required', 'true');
		await expect.element(page.getByRole('grid')).not.toHaveAttribute('aria-required');
	});

	it('marks no date required by default', async () => {
		await setupInForm();

		for (const cell of page.getByRole('gridcell').elements()) {
			expect(cell).not.toHaveAttribute('aria-required');
		}
	});

	it('blocks submission while required and empty', async () => {
		const { form } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);

		await date('2026-03-12').click();

		await expect.poll(() => form.checkValidity()).toBe(true);
	});

	it('is not required by default', async () => {
		const { form } = await setupInForm();

		expect(form.checkValidity()).toBe(true);
	});

	it('does not block submission when disabled, even if required', async () => {
		const { form } = await setupInForm({ required: true, disabled: true });

		expect(form.checkValidity()).toBe(true);
	});

	it('focuses its tab stop and shows the browser’s message when a submit finds no date', async () => {
		const { grid, onsubmit } = await setupInForm({ required: true, description: 'Pick one.' });
		const message = requiredMessage();

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(date('2026-03-01')).toHaveFocus();
		await expect.element(page.getByText(message)).toBeInTheDocument();
		await expect.element(grid).toHaveAccessibleDescription(`Pick one. ${message}`);
		expect(datesInvalid()).toBe(true);
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('clears the browser’s message once a date is selected', async () => {
		const { form } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(page.getByText(requiredMessage())).toBeInTheDocument();

		await date('2026-03-12').click();

		await expect.element(page.getByText(requiredMessage())).not.toBeInTheDocument();
		expect(datesInvalid()).toBe(false);
	});

	it('clears the browser’s message on reset', async () => {
		const { form, reset } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(page.getByText(requiredMessage())).toBeInTheDocument();

		await reset();

		await expect.element(page.getByText(requiredMessage())).not.toBeInTheDocument();
	});

	// The browser's own message would point at the hidden input; no test can see the bubble itself.
	it('cancels the browser’s own message for the hidden constraint', async () => {
		const { form } = await setupInForm({ required: true });
		const prevented: boolean[] = [];
		form.addEventListener(
			'invalid',
			(event) => {
				queueMicrotask(() => prevented.push(event.defaultPrevented));
			},
			true
		);

		form.reportValidity();
		await expect.poll(() => prevented).toEqual([true]);
	});

	it('shows its error in place of the browser’s message', async () => {
		const { form, grid } = await setupInForm({ required: true, error: 'Choose a date.' });

		form.checkValidity();

		await expect.element(grid).toHaveAccessibleDescription('Choose a date.');
	});

	it('leaves focus to an earlier invalid field when a submit is blocked', async () => {
		const { form } = await setupInForm({ required: true });
		const earlier = document.createElement('input');
		earlier.required = true;
		earlier.setAttribute('aria-label', 'Name');
		form.prepend(earlier);

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveFocus();
		expect(datesInvalid()).toBe(true);
		// Firefox would leave the input's message up once the form is gone, eating later clicks.
		earlier.blur();
	});

	it('passes focus a script gives the required constraint on to its tab stop', async () => {
		const { grid } = await setupInForm({ required: true, min: '2026-03-05' });
		const constraint = grid.element().parentElement!.querySelector(':invalid') as HTMLElement;

		// No user action reaches the hidden constraint; a script, such as a form library focusing the
		// first invalid field, can.
		constraint.focus();

		await expect.element(date('2026-03-05')).toHaveFocus();
	});

	it('keeps the required constraint out of sight, the accessibility tree and the tab order', async () => {
		const { grid } = await setupInForm({ required: true });
		const constraint = grid.element().parentElement!.querySelector(':invalid')!;
		expect(getComputedStyle(constraint).opacity).toBe('0');
		await tabTo(date('2026-03-01'));

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'Reset' })).toHaveFocus();
		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: '2026-03-12', error: 'Pick a weekday.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores its initial date and month on reset, and reports the change', async () => {
		const { grid, onchange, entries, reset } = await setupInForm({ value: '2026-03-12' });
		await nextButton().click();
		await date('2026-04-20').click();
		onchange.mockClear();

		await reset();

		await expect.poll(entries).toEqual([['due', '2026-03-12']]);
		await expect.element(grid).toHaveAccessibleName('Due date March 2026');
		expect(selectedDates()).toEqual(['Thursday, March 12, 2026']);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-12');
	});

	it('moves its tab stop back to the restored date on reset', async () => {
		const { reset } = await setupInForm({ value: '2026-03-12' });
		await date('2026-03-20').click();

		await reset();
		await afterReset();

		const tabStops = page
			.getByRole('gridcell')
			.elements()
			.filter((cell) => cell.tabIndex === 0);
		expect(tabStops).toEqual([date('2026-03-12').element()]);
	});

	it('clears a date selected since mounting on reset, back to its first month, and reports it', async () => {
		const { form, grid, onchange, entries, reset } = await setupInForm({ required: true });
		await nextButton().click();
		await date('2026-04-12').click();
		onchange.mockClear();

		await reset();
		await afterReset();

		expect(entries()).toEqual([['due', '']]);
		expect(selectedDates()).toEqual([]);
		await expect.element(grid).toHaveAccessibleName('Due date March 2026');
		expect(form.checkValidity()).toBe(false);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it('keeps the required constraint in step after a reset with nothing changed', async () => {
		const { form, reset } = await setupInForm({ required: true, value: '2026-03-12' });

		await reset();
		await afterReset();

		expect(form.checkValidity()).toBe(true);
	});

	it('leaves the value and onchange alone on a reset with nothing changed', async () => {
		const { onchange, reset } = await setupInForm({ value: '2026-03-12' });

		await reset();
		await afterReset();

		expect(selectedDates()).toEqual(['Thursday, March 12, 2026']);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, grid, onchange, reset, unmount } = await setupInForm({ value: '2026-03-12' });
		await date('2026-03-20').click();
		onchange.mockClear();
		const control = grid.element().parentElement!;
		await unmount();
		form.append(control);

		await reset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, onchange, reset } = await setupInForm({ value: '2026-03-12' });
		await date('2026-03-20').click();
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await reset();
		await afterReset();

		expect(selectedDates()).toEqual(['Friday, March 20, 2026']);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('does not submit on Enter', async () => {
		const { onsubmit } = await setupInForm();
		await tabTo(date('2026-03-01'));

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
		expect(selectedDates()).toEqual(['Sunday, March 1, 2026']);
	});

	it('submits to, takes focus for, and resets with the form named by form, from outside it', async () => {
		const { form, entries, reset, onsubmit } = await setupInForm({ value: '2026-03-12' });
		form.id = 'invoice';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(Calendar, {
			target: outside,
			props: {
				label: 'Paid on',
				previousMonthLabel: 'Earlier',
				nextMonthLabel: 'Later',
				month: '2026-05',
				name: 'paid',
				form: 'invoice',
				required: true,
				onchange
			}
		});
		const paid = page.getByRole('grid', { name: 'Paid on May 2026' });

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));
		await expect.element(date('2026-05-01')).toHaveFocus();
		expect(onsubmit).not.toHaveBeenCalled();

		await paid.getByRole('gridcell', { name: 'Friday, May 8, 2026' }).click();
		await expect.poll(entries).toEqual([
			['due', '2026-03-12'],
			['paid', '2026-05-08']
		]);

		await reset();
		await afterReset();
		expect(entries()).toEqual([
			['due', '2026-03-12'],
			['paid', '']
		]);
	});
});

import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { DateRangePicker, type DateRangePickerProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import {
	date,
	dateNames,
	drawnDates,
	namesFrom,
	selectedDates,
	today
} from '../fixtures/calendar-dates.js';
import { expectClosed } from '../fixtures/calendar-dialog.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { expectFieldFocusRing, expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
import {
	addFormButtons,
	afterReset,
	chooseByTyping,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	formEntries,
	formOnPage
} from '../fixtures/form.js';
import { tabTo } from '../fixtures/focus.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { rect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

type Props = Partial<ComponentProps<typeof DateRangePicker>>;

const required = {
	label: 'Stay',
	startLabel: 'Check-in',
	endLabel: 'Check-out',
	buttonLabel: 'Choose dates',
	previousMonthLabel: 'Previous month',
	nextMonthLabel: 'Next month'
};

const march = { start: '2026-03-12', end: '2026-03-15' };

async function setup(props: Props = {}) {
	const onchange = vi.fn();
	const result = await render(DateRangePicker, { ...required, onchange, ...props });
	return { ...result, start: start(), end: end(), button: button(), onchange };
}

const group = () => page.getByRole('group', { name: 'Stay' });
const start = () => page.getByRole('textbox', { name: 'Check-in' });
const end = () => page.getByRole('textbox', { name: 'Check-out' });
const button = () => page.getByRole('button', { name: 'Choose dates' });
const dialog = () => page.getByRole('dialog', { name: 'Stay' });
const grid = () => page.getByRole('grid');
const cancel = () => page.getByRole('button', { name: 'Cancel' });
async function openCalendar() {
	await userEvent.click(button());
	await expect.element(dialog()).toBeVisible();
}

describe('DateRangePicker', () => {
	it('lays out and frames its control as every field does', async () => {
		const { start, end } = await setup();

		expectFieldLayout(start.element().closest('.date-range-picker')!);
		expectFieldFrame(start.element());
		expectFieldFrame(end.element());
	});

	it('draws the focus ring every field does for keyboard focus', async () => {
		const { start } = await setup();

		await expectFieldFocusRing(start);
	});

	it('groups a field for each date under its label', async () => {
		await setup();

		await expect.element(group()).toBeVisible();
		expect(group().getByRole('textbox').all()).toHaveLength(2);
		await expect.element(group().getByRole('textbox', { name: 'Check-in' })).toBeVisible();
		await expect.element(group().getByRole('textbox', { name: 'Check-out' })).toBeVisible();
	});

	it('shows its dates in the fields, as the locale writes dates', async () => {
		const { start, end } = await setup({ value: march });

		await expect.element(start).toHaveValue('03/12/2026');
		await expect.element(end).toHaveValue('03/15/2026');
		await expect.element(start).toHaveAttribute('type', 'text');
		await expect.element(end).toHaveAttribute('type', 'text');
	});

	it('shows nothing in the fields without a value', async () => {
		const { start, end } = await setup();

		await expect.element(start).toHaveValue('');
		await expect.element(end).toHaveValue('');
	});

	it('writes its dates in the numeric form of its locale', async () => {
		const { start, end } = await setup({ value: march, locale: 'de' });

		await expect.element(start).toHaveValue('12.03.2026');
		await expect.element(end).toHaveValue('15.03.2026');
	});

	it('rewrites its dates, and reads typed dates, in a locale set by the parent', async () => {
		const { start, end, onchange, rerender } = await setup({ value: march });

		await rerender({ locale: 'de' });
		await expect.element(start).toHaveValue('12.03.2026');
		await expect.element(end).toHaveValue('15.03.2026');
		await end.fill('20.3.2026');
		await userEvent.tab();

		expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-12', end: '2026-03-20' });
	});

	it('shows a value set by the parent', async () => {
		const { start, end, rerender } = await setup({ value: march });

		await rerender({ value: { start: '2026-04-01', end: '2026-04-03' } });

		await expect.element(start).toHaveValue('04/01/2026');
		await expect.element(end).toHaveValue('04/03/2026');
	});

	it('writes a typed date back through bind:value, replacing the object', async () => {
		const initial = { ...march };
		let bound: DateRangePickerProps['value'] = initial;
		await render(DateRangePicker, {
			...required,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});

		await end().fill('3/20/2026');
		await userEvent.tab();

		expect(bound).toEqual({ start: '2026-03-12', end: '2026-03-20' });
		expect(initial).toEqual(march);
	});

	it('has a button beside the fields that opens a dialog, which never submits', async () => {
		const { button } = await setup();

		await expect.element(button).toHaveAttribute('type', 'button');
		await expect.element(button).toHaveAttribute('aria-haspopup', 'dialog');
		await expectClosed();
	});

	describe('button name', () => {
		const changeButtonLabel = (from: string, to: string) => `Change dates, ${from} to ${to}`;
		const changeName = 'Change dates, Thursday, March 12, 2026 to Sunday, March 15, 2026';

		it('names the button after the selected range with changeButtonLabel', async () => {
			await setup({ value: march, changeButtonLabel });

			await expect
				.element(page.getByRole('button', { name: changeName }))
				.toHaveAttribute('aria-haspopup', 'dialog');
			await expect.element(button()).not.toBeInTheDocument();
		});

		it('renames the button after a range chosen from the calendar', async () => {
			await setup({ value: march, changeButtonLabel });
			await userEvent.click(page.getByRole('button', { name: /^Change dates/ }));

			await userEvent.click(date('2026-03-20'));
			await userEvent.click(date('2026-03-22'));

			await expect
				.element(
					page.getByRole('button', {
						name: 'Change dates, Friday, March 20, 2026 to Sunday, March 22, 2026'
					})
				)
				.toHaveFocus();
		});

		it('writes the dates in the button name in its locale', async () => {
			await setup({ value: march, locale: 'fr', changeButtonLabel });

			await expect
				.element(
					page.getByRole('button', {
						name: 'Change dates, jeudi 12 mars 2026 to dimanche 15 mars 2026'
					})
				)
				.toBeVisible();
		});

		it.each([
			['without a value', { changeButtonLabel }],
			['with only a start', { value: { start: '2026-03-12' }, changeButtonLabel }],
			['with only an end', { value: { end: '2026-03-15' }, changeButtonLabel }],
			['without changeButtonLabel', { value: march }],
			['for a date that names none', { value: { ...march, end: '2026-02-30' }, changeButtonLabel }]
		])('keeps buttonLabel %s', async (_, props) => {
			const { button } = await setup(props);

			await expect.element(button).toBeVisible();
		});
	});

	describe('typing', () => {
		it('takes a typed start once its field loses focus, writing it in full', async () => {
			const { start, onchange } = await setup();

			await start.fill('3/5/2026');
			expect(onchange).not.toHaveBeenCalled();
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-05' });
			await expect.element(start).toHaveValue('03/05/2026');
		});

		it('takes a typed end, keeping the start', async () => {
			const { end, onchange } = await setup({ value: march });

			await end.fill('3/20/2026');
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-12', end: '2026-03-20' });
			await expect.element(end).toHaveValue('03/20/2026');
		});

		it('reads dates typed in the order of its locale', async () => {
			const { start, onchange } = await setup({ locale: 'de' });

			await start.fill('5.3.2026');
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-05' });
			await expect.element(start).toHaveValue('05.03.2026');
		});

		it('takes a start equal to the end, for a range of one day', async () => {
			const { start, onchange } = await setup({ value: march });

			await start.fill('3/15/2026');
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-15', end: '2026-03-15' });
		});

		it.each([
			['text that names no date', start, '13/45/2026', '03/12/2026'],
			['a start before min', start, '03/01/2026', '03/12/2026'],
			['a start after the end', start, '03/16/2026', '03/12/2026'],
			['an end before the start', end, '03/11/2026', '03/15/2026'],
			['an end after max', end, '03/31/2026', '03/15/2026']
		])('reverts %s when its field loses focus', async (_, field, text, reverted) => {
			const { onchange } = await setup({
				value: march,
				min: '2026-03-10',
				max: '2026-03-20'
			});

			await field().fill(text);
			await userEvent.tab();

			await expect.element(field()).toHaveValue(reverted);
			expect(onchange).not.toHaveBeenCalled();
		});

		it.each([
			[
				'a start after max, without an end',
				{ start: '2026-03-12' },
				start,
				'03/25/2026',
				'03/12/2026'
			],
			['an end before min, without a start', { end: '2026-03-15' }, end, '03/05/2026', '03/15/2026']
		])('reverts %s', async (_, value, field, text, reverted) => {
			const { onchange } = await setup({ value, min: '2026-03-10', max: '2026-03-20' });

			await field().fill(text);
			await userEvent.tab();

			await expect.element(field()).toHaveValue(reverted);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('takes a start after an end that names no date', async () => {
			const { start, onchange } = await setup({ value: { end: '2026-02-30' } });

			await start.fill('3/12/2026');
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-12', end: '2026-02-30' });
		});

		it('leaves a date that names none alone when its field loses focus untouched', async () => {
			const { end, onchange } = await setup({ value: { ...march, end: '2026-02-30' } });

			await end.click();
			await userEvent.tab();

			await expect.element(end).toHaveValue('');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('clears a date when its field is emptied', async () => {
			const { start, onchange } = await setup({ value: march });

			await start.clear();
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: undefined, end: '2026-03-15' });
		});

		it('does not fire onchange when the typed date is the current one', async () => {
			const { start, onchange } = await setup({ value: march });

			await start.fill('3/12/2026');
			await userEvent.tab();

			expect(onchange).not.toHaveBeenCalled();
			await expect.element(start).toHaveValue('03/12/2026');
		});

		it.each([
			['start', start, '3/10/2026', { start: '2026-03-10', end: '2026-03-15' }],
			['end', end, '3/20/2026', { start: '2026-03-12', end: '2026-03-20' }]
		])('takes a typed %s on Enter', async (_, field, text, changed) => {
			const { onchange } = await setup({ value: march });
			await field().fill(text);

			await userEvent.keyboard('{Enter}');

			expect(onchange).toHaveBeenCalledExactlyOnceWith(changed);
			await expect.element(field()).toHaveFocus();
		});
	});

	describe('opening', () => {
		it('opens a modal dialog named by its label, holding the calendar', async () => {
			await setup({ value: march });

			await openCalendar();

			await expect.element(dialog()).toHaveAttribute('aria-modal', 'true');
			expect(dialog().element().matches(':modal')).toBe(true);
			await expect.element(grid()).toHaveAccessibleName('Stay March 2026');
		});

		it('focuses the first date of the range, and marks every date in it selected', async () => {
			await setup({ value: march });

			await openCalendar();

			await expect.element(date('2026-03-12')).toHaveFocus();
			expect(selectedDates()).toEqual(
				dateNames('2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15')
			);
		});

		it('marks a range given end first in order', async () => {
			await setup({ value: { start: '2026-03-15', end: '2026-03-13' } });

			await openCalendar();

			expect(selectedDates()).toEqual(dateNames('2026-03-13', '2026-03-14', '2026-03-15'));
		});

		it('focuses and marks the end alone without a start', async () => {
			await setup({ value: { end: '2026-05-04' } });

			await openCalendar();

			await expect.element(date('2026-05-04')).toHaveFocus();
			expect(selectedDates()).toEqual(dateNames('2026-05-04'));
		});

		it('opens on the end when the start names no date', async () => {
			await setup({ value: { start: '2026-02-30', end: '2026-03-15' } });

			await openCalendar();

			await expect.element(date('2026-03-15')).toHaveFocus();
			expect(selectedDates()).toEqual(dateNames('2026-03-15'));
		});

		it('keeps the tab stop on the first date of the range when its month is shown again', async () => {
			await setup({ value: march });
			await openCalendar();

			await userEvent.keyboard('{PageDown}');
			await userEvent.click(page.getByRole('button', { name: 'Previous month' }));

			await expect.element(date('2026-03-12')).toHaveAttribute('tabindex', '0');
		});

		it('focuses today, with nothing selected, without a value', async () => {
			today('2027-08-18');
			await setup();

			await openCalendar();

			await expect.element(date('2027-08-18')).toHaveFocus();
			expect(selectedDates()).toEqual([]);
		});

		it('focuses the earliest date it allows when today is before min', async () => {
			today('2027-08-18');
			await setup({ min: '2027-08-20' });

			await openCalendar();

			await expect.element(date('2027-08-20')).toHaveFocus();
		});

		it.each(['{Enter}', ' '])('opens from the keyboard with %s on the button', async (key) => {
			const { button } = await setup({ value: march });
			await tabTo(button);

			await userEvent.keyboard(key);

			await expect.element(dialog()).toBeVisible();
			await expect.element(date('2026-03-12')).toHaveFocus();
		});

		it('passes its locale, week start, bounds and year labels on to the calendar', async () => {
			await setup({
				value: march,
				locale: 'fr',
				firstDayOfWeek: 1,
				min: '2026-03-10',
				max: '2026-03-20',
				previousYearLabel: 'Previous year',
				nextYearLabel: 'Next year'
			});

			await openCalendar();

			await expect.element(grid()).toHaveAccessibleName('Stay mars 2026');
			expect(page.getByRole('columnheader').first().element()).toHaveAttribute('abbr', 'lundi');
			await expect
				.element(page.getByRole('gridcell', { name: 'lundi 9 mars 2026' }))
				.toHaveAttribute('aria-disabled', 'true');
			await expect
				.element(page.getByRole('gridcell', { name: 'samedi 21 mars 2026' }))
				.toHaveAttribute('aria-disabled', 'true');
			await expect.element(page.getByRole('button', { name: 'Previous year' })).toBeVisible();
			await expect.element(page.getByRole('button', { name: 'Next year' })).toBeVisible();
		});

		it('opens directly below the fields, aligned to their start', async () => {
			await setup();

			await openCalendar();

			const fields = rect(start().element());
			const popup = rect(dialog().element());
			expect(popup.top - fields.bottom).toBeCloseTo(4);
			expect(popup.left).toBeCloseTo(fields.left);
		});

		it('opens above the fields near the bottom of the viewport', async () => {
			const target = addToBody(
				'<div style="position: fixed; inset-inline: 0; inset-block-end: 1rem"></div>'
			);
			await render(DateRangePicker, { target: target as HTMLElement, props: required });

			await openCalendar();

			expect(rect(dialog().element()).bottom).toBeLessThanOrEqual(rect(start().element()).top);
		});

		it('aligns to the start of the fields on a right-to-left page', async () => {
			rightToLeftPage();
			await setup();

			await openCalendar();

			expect(rect(dialog().element()).right).toBeCloseTo(rect(start().element()).right);
		});
	});

	describe('choosing', () => {
		it('starts a new range at the first date chosen, staying open', async () => {
			const { start, onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.click(date('2026-03-20'));

			await expect.element(dialog()).toBeVisible();
			expect(selectedDates()).toEqual(dateNames('2026-03-20'));
			await expect.element(date('2026-03-20')).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
			await expect.element(start).toHaveValue('03/12/2026');
		});

		it('ends the range at the second date chosen, closes, and returns focus to the button', async () => {
			const { start, end, button, onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.click(date('2026-03-20'));
			await userEvent.click(date('2026-03-24'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-20', end: '2026-03-24' });
			await expect.element(start).toHaveValue('03/20/2026');
			await expect.element(end).toHaveValue('03/24/2026');
			await expectClosed();
			await expect.element(button).toHaveFocus();
		});

		it('puts the dates in order when the second comes first', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.click(date('2026-03-24'));
			await userEvent.click(date('2026-03-20'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-20', end: '2026-03-24' });
		});

		it('takes the same date chosen twice as a range of one day', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.click(date('2026-03-18'));
			await userEvent.click(date('2026-03-18'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-18', end: '2026-03-18' });
			await expectClosed();
		});

		it.each(['{Enter}', ' '])('chooses the focused dates with %s', async (key) => {
			const { start, end, button, onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.keyboard(`{ArrowRight}${key}`);
			await expect.element(dialog()).toBeVisible();
			await userEvent.keyboard(`{ArrowDown}${key}`);

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-13', end: '2026-03-20' });
			await expect.element(start).toHaveValue('03/13/2026');
			await expect.element(end).toHaveValue('03/20/2026');
			await expectClosed();
			await expect.element(button).toHaveFocus();
		});

		it('ends the range in another month', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.keyboard('{Enter}{PageDown}{Enter}');

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-12', end: '2026-04-12' });
		});

		it('closes on the same range chosen again, without firing onchange', async () => {
			const { button, onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.click(date('2026-03-12'));
			await userEvent.click(date('2026-03-15'));

			await expectClosed();
			await expect.element(button).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('returns focus to the button after a click that did not focus it', async () => {
			const { button } = await setup({ value: march });

			// A click focuses no button in Safari on macOS; userEvent.click focuses in every engine.
			(button.element() as HTMLButtonElement).click();
			await expect.element(dialog()).toBeVisible();
			await userEvent.keyboard('{Escape}');

			await expectClosed();
			await expect.element(button).toHaveFocus();
		});

		it('ignores a click or Enter on a date outside min and max', async () => {
			const { onchange } = await setup({ value: march, min: '2026-03-10' });
			await openCalendar();

			// Playwright waits for a disabled cell to be enabled before clicking.
			await date('2026-03-09').click({ force: true });
			await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{Enter}');
			await expect.element(date('2026-03-10')).toHaveFocus();
			expect(selectedDates()).toEqual(dateNames('2026-03-10'));
			await date('2026-03-09').click({ force: true });

			await expect.element(dialog()).toBeVisible();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Enter with a modifier key to the browser', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();
			const defaultAllowed = keyDefaultAllowed();

			await userEvent.keyboard('{ArrowRight}{Control>}{Enter}{/Control}');

			expect(defaultAllowed()).toBe(true);
			expect(selectedDates()).toEqual(
				dateNames('2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15')
			);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('drops the first date chosen on Escape, staying open until a second Escape', async () => {
			const { button, onchange } = await setup({ value: march });
			await openCalendar();
			await userEvent.click(date('2026-03-20'));

			await userEvent.keyboard('{Escape}');

			await expect.element(dialog()).toBeVisible();
			expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
			await userEvent.keyboard('{Escape}');
			await expectClosed();
			await expect.element(button).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('drops a range left unfinished, showing the value when it opens again', async () => {
			const { onchange } = await setup({ value: march, closeLabel: 'Cancel' });
			await openCalendar();
			await userEvent.click(date('2026-03-20'));
			await userEvent.click(cancel());
			await expectClosed();

			await openCalendar();
			await userEvent.click(date('2026-03-02'));

			expect(selectedDates()).toEqual(dateNames('2026-03-02'));
			expect(onchange).not.toHaveBeenCalled();
			await userEvent.click(cancel());
			await openCalendar();
			expect(selectedDates()).toEqual(
				dateNames('2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15')
			);
		});
	});

	describe('describing the range', () => {
		it('describes the first and last dates by the fields’ labels, and no date between', async () => {
			await setup({ value: march });

			await openCalendar();

			await expect.element(date('2026-03-12')).toHaveAccessibleDescription('Check-in');
			await expect.element(date('2026-03-15')).toHaveAccessibleDescription('Check-out');
			await expect.element(date('2026-03-13')).not.toHaveAttribute('aria-describedby');
			await expect.element(date('2026-03-16')).not.toHaveAttribute('aria-describedby');
		});

		it('describes the date of a one-day range by both labels', async () => {
			await setup({ value: { start: '2026-03-12', end: '2026-03-12' } });

			await openCalendar();

			await expect.element(date('2026-03-12')).toHaveAccessibleDescription('Check-in Check-out');
		});

		it('previews the range to the date hovered after the first is chosen, describing its ends', async () => {
			await setup({ value: march });
			await openCalendar();
			await userEvent.click(date('2026-03-20'));

			await userEvent.hover(date('2026-03-24'));

			expect(drawnDates()).toEqual(namesFrom('2026-03-20', '2026-03-24'));
			expect(selectedDates()).toEqual(dateNames('2026-03-20'));
			await expect.element(date('2026-03-20')).toHaveAccessibleDescription('Check-in');
			await expect.element(date('2026-03-24')).toHaveAccessibleDescription('Check-out');
			await expect.element(date('2026-03-12')).not.toHaveAttribute('aria-describedby');
		});

		it('previews the range to the date focused after the first is chosen', async () => {
			await setup({ value: march });
			await openCalendar();

			await userEvent.keyboard('{Enter}{ArrowDown}');

			expect(drawnDates()).toEqual(namesFrom('2026-03-12', '2026-03-19'));
			expect(selectedDates()).toEqual(dateNames('2026-03-12'));
		});

		it('shows and announces endPrompt once the first date is chosen', async () => {
			await setup({ value: march, endPrompt: 'Now choose the check-out date' });
			await openCalendar();
			const prompt = dialog().element().querySelector('[aria-live="polite"]:not(.month)');
			expect(prompt).not.toBeNull();
			expect(prompt).toHaveTextContent('');

			await userEvent.click(date('2026-03-20'));

			await expect.element(dialog().getByText('Now choose the check-out date')).toBeVisible();
			expect(prompt).toHaveTextContent('Now choose the check-out date');
		});

		it('clears endPrompt on Escape', async () => {
			await setup({ value: march, endPrompt: 'Now choose the check-out date' });
			await openCalendar();
			await userEvent.click(date('2026-03-20'));

			await userEvent.keyboard('{Escape}');

			await expect.element(dialog()).toBeVisible();
			await expect
				.element(dialog().getByText('Now choose the check-out date'))
				.not.toBeInTheDocument();
		});

		it('clears endPrompt when it opens again', async () => {
			await setup({
				value: march,
				endPrompt: 'Now choose the check-out date',
				closeLabel: 'Cancel'
			});
			await openCalendar();
			await userEvent.click(date('2026-03-20'));
			await userEvent.click(cancel());
			await expectClosed();

			await openCalendar();

			await expect
				.element(dialog().getByText('Now choose the check-out date'))
				.not.toBeInTheDocument();
		});

		it('takes no room in the dialog until the first date is chosen', async () => {
			const { rerender } = await setup({ value: march });
			await openCalendar();
			const height = rect(dialog().element()).height;
			await userEvent.keyboard('{Escape}');
			await expectClosed();
			await rerender({ endPrompt: 'Now choose the check-out date' });

			await openCalendar();

			expect(rect(dialog().element()).height).toBeCloseTo(height, 0);
		});

		it('renders no prompt without endPrompt', async () => {
			await setup({ value: march });
			await openCalendar();

			await userEvent.click(date('2026-03-20'));

			expect(dialog().element().querySelectorAll('[aria-live]')).toHaveLength(1);
		});
	});

	describe('closing', () => {
		it('closes on Escape without a change, returning focus to the button', async () => {
			const { button, onchange } = await setup({ value: march });
			await openCalendar();

			await userEvent.keyboard('{ArrowRight}{Escape}');

			await expectClosed();
			await expect.element(button).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('closes on a click outside it', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();

			const { right, top } = rect(dialog().element());

			// userEvent.click aims only at an element, and the page under the backdrop is inert.
			await commands.dragPointer([{ x: right + 40, y: top + 20 }]);

			await expectClosed();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stays open when a press inside it is released outside it', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();
			const heading = rect(page.getByText('March 2026').element());
			const { right, top } = rect(dialog().element());

			await commands.dragPointer([
				{ x: heading.left + 4, y: heading.top + heading.height / 2 },
				{ x: right + 40, y: top + 20 }
			]);

			await expect.element(dialog()).toBeVisible();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stays open when a press outside it is released inside it', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();
			const heading = rect(page.getByText('March 2026').element());
			const { right, top } = rect(dialog().element());

			await commands.dragPointer([
				{ x: right + 40, y: top + 20 },
				{ x: heading.left + 4, y: heading.top + heading.height / 2 }
			]);

			await expect.element(dialog()).toBeVisible();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stays open on a click on it with no pointer press, as from assistive technology', async () => {
			const { onchange } = await setup({ value: march });
			await openCalendar();

			// Assistive technology clicks without pressing a pointer, which userEvent can't produce.
			(dialog().element() as HTMLDialogElement).click();

			await expect.element(dialog()).toBeVisible();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stays open on a click inside it that misses the dates', async () => {
			await setup({ value: march });
			await openCalendar();

			await userEvent.click(page.getByText('March 2026'));

			await expect.element(dialog()).toBeVisible();
		});

		it('closes from a close button, given its text', async () => {
			const { button, onchange } = await setup({ value: march, closeLabel: 'Cancel' });
			await openCalendar();
			const close = cancel();
			await expect.element(close).toHaveAttribute('type', 'button');

			await userEvent.click(date('2026-03-20'));
			await userEvent.click(close);

			await expectClosed();
			await expect.element(button).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('renders no close button without its text', async () => {
			await setup();
			await openCalendar();

			expect(
				dialog()
					.getByRole('button')
					.all()
					.map((found) => found.element().getAttribute('aria-label'))
			).toEqual(['Previous month', 'Next month']);
		});

		it('keeps Tab within the dialog', async () => {
			await setup({ value: march, closeLabel: 'Cancel' });
			await openCalendar();

			await userEvent.tab();
			await expect.element(cancel()).toHaveFocus();
			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'Previous month' })).toHaveFocus();
		});
	});

	describe('disabled', () => {
		it('disables both fields and the button', async () => {
			const { start, end, button } = await setup({ disabled: true, value: march });

			await expect.element(start).toBeDisabled();
			await expect.element(end).toBeDisabled();
			await expect.element(button).toBeDisabled();
		});

		it('fades out', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			const { start, end, button } = await setup({ disabled: true });

			for (const part of [start, end, button]) {
				expect(getComputedStyle(part.element()).opacity).toBe('0.3');
			}
		});
	});

	describe('styles', () => {
		it('draws both field borders with --ui-color-danger given an error', async () => {
			const { start, end } = await setup({ error: 'Choose your dates.' });
			const borders = () =>
				[start, end].map((field) => getComputedStyle(field.element()).borderTopColor);
			expect(borders()).toEqual(['oklch(0.52 0.2 27)', 'oklch(0.52 0.2 27)']);

			overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');

			expect(borders()).toEqual(['oklch(0.5 0.2 140)', 'oklch(0.5 0.2 140)']);
		});

		it('takes the dark token values in a dark color-scheme subtree', async () => {
			const { container, start } = await setup({ error: 'Choose your dates.' });

			container.style.colorScheme = 'dark';

			expect(getComputedStyle(start.element()).borderTopColor).toBe('oklch(0.72 0.16 27)');
		});

		it('styles its fields, button and dialog with the design tokens, which consumers can override', async () => {
			const { start, end, button } = await setup();
			await openCalendar();
			const radii = () =>
				[start, end, button, dialog()].map(
					(part) => getComputedStyle(part.element()).borderTopLeftRadius
				);
			expect(radii()).toEqual(['6px', '6px', '6px', '6px']);

			overrideToken('--ui-radius-md', '12px');

			expect(radii()).toEqual(['12px', '12px', '12px', '12px']);
		});

		it('fills the ends of the range with the accent, and the dates between with a tint of it', async () => {
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await setup({ value: march });
			await openCalendar();
			const background = (iso: string) => getComputedStyle(date(iso).element()).backgroundColor;

			expect(background('2026-03-12')).toBe('oklch(0.5 0.2 140)');
			expect(background('2026-03-15')).toBe('oklch(0.5 0.2 140)');
			expect(background('2026-03-13')).toBe(background('2026-03-14'));
			expect(background('2026-03-13')).toMatch(/^oklch\(0\.9\d* 0\.0\d+ 140/);
			expect(getComputedStyle(date('2026-03-13').element()).color).toBe(
				getComputedStyle(grid().element()).color
			);
		});

		it('marks the ends of the range with the system selection colors, and outlines the dates between, in forced colors mode', async () => {
			await forceColors();
			await setup({ value: march });
			await openCalendar();
			const [selected, selectedText, canvas, canvasText] = systemColors(
				'SelectedItem',
				'SelectedItemText',
				'Canvas',
				'CanvasText'
			);

			for (const iso of ['2026-03-12', '2026-03-15']) {
				const style = getComputedStyle(date(iso).element());
				expect([style.backgroundColor, style.color]).toEqual([selected, selectedText]);
			}
			const between = getComputedStyle(date('2026-03-13').element());
			expect([between.backgroundColor, between.color, between.borderTopColor]).toEqual([
				canvas,
				canvasText,
				selected
			]);
			expect(between.borderTopWidth).not.toBe('0px');
		});

		it('sets the fields side by side, start first, with the button at the end lined up with them', async () => {
			const { start, end, button } = await setup();

			const [from, to, trigger] = [start, end, button].map((part) => rect(part.element()));
			expect(from.right).toBeLessThan(to.left);
			expect(to.right).toBeLessThan(trigger.left);
			expect(trigger.top).toBeCloseTo(to.top);
			expect(trigger.bottom).toBeCloseTo(to.bottom);
			expect(from.width).toBeCloseTo(to.width);
		});

		it('mirrors its layout in right-to-left text', async () => {
			rightToLeftPage();
			const { start, end, button } = await setup();

			const [from, to, trigger] = [start, end, button].map((part) => rect(part.element()));
			expect(from.left).toBeGreaterThan(to.right);
			expect(to.left).toBeGreaterThan(trigger.right);
		});

		it('takes its minimum width from --ui-field-min-inline-size', async () => {
			overrideToken('--ui-field-min-inline-size', '40rem');
			// Wider than the page, which a field never grows past, and sized to its content inside it.
			await render(DateRangePicker, {
				target: addToBody('<div style="inline-size: 1000px"></div>') as HTMLElement,
				props: { ...required, style: 'inline-size: fit-content' }
			});

			expect(rect(group().element()).width).toBe(640);
		});

		it('leaves the page under the dialog undimmed', async () => {
			await setup();
			await openCalendar();

			expect(getComputedStyle(dialog().element(), '::backdrop').backgroundColor).toBe(
				'rgba(0, 0, 0, 0)'
			);
		});
	});
});

describe('DateRangePicker attributes', () => {
	const root = () => group().element().closest('.date-range-picker');
	const hiddenInputs = () => [...root()!.querySelectorAll('input[type="hidden"]')];

	it('puts class and style on the root, alongside its own class', async () => {
		await setup({ class: ['wide', { hidden: false }], style: 'width: 50rem' });

		expect(root()).toHaveClass('date-range-picker', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()!).width).toBe('800px');
		await expect.element(group()).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block; min-width: 0 }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()!).display).toBe('block');
		expect(getComputedStyle(root()!).minWidth).toBe('0px');
	});

	it('passes other attributes to the group only', async () => {
		const { start, end, button } = await setup({
			startName: 'from',
			'data-testid': 'stay',
			title: 'Your stay'
		});

		await expect.element(group()).toHaveAttribute('data-testid', 'stay');
		await expect.element(group()).toHaveAttribute('title', 'Your stay');
		expect(root()).not.toHaveAttribute('data-testid');
		for (const part of [start, end, button]) {
			await expect.element(part).not.toHaveAttribute('data-testid');
		}
		for (const hidden of hiddenInputs()) expect(hidden).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the group', async () => {
		let ref: HTMLDivElement | null | undefined;
		await render(DateRangePicker, {
			...required,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(group().element());
	});

	it('keeps the role it owns', async () => {
		// @ts-expect-error `role` is owned.
		await setup({ role: 'region' });

		await expect.element(group()).toHaveAttribute('role', 'group');
	});

	it('names the group after its label, then a consumer aria-labelledby', async () => {
		addToBody('<p id="trip">Trip to Lisbon</p>');
		await setup({ 'aria-labelledby': 'trip' });

		await expect.element(page.getByRole('group', { name: 'Stay Trip to Lisbon' })).toBeVisible();
	});

	it('passes through handlers to the group', async () => {
		const onfocusin = vi.fn();
		const { end } = await setup({ onfocusin });

		await end.click();

		expect(onfocusin).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('DateRangePicker in a form', () => {
	async function setupInForm(props: Props = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(DateRangePicker, {
			target: form,
			props: { ...required, startName: 'check-in', endName: 'check-out', onchange, ...props }
		});
		// A form with two text fields submits on Enter only through a submit button.
		addFormButtons(form, 'submit', 'reset');
		const entries = () => formEntries(form);
		return { form, start: start(), end: end(), onchange, onsubmit, entries, unmount };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Up to two weeks.', error: 'Choose your dates.' },
			'Up to two weeks. Choose your dates.',
			true
		],
		['description only', { description: 'Up to two weeks.' }, 'Up to two weeks.', false],
		['error only', { error: 'Choose your dates.' }, 'Choose your dates.', true]
	])('links the %s to both fields', async (_, props, description, invalid) => {
		const { start, end } = await setupInForm(props);

		await expectFieldMessages(start, props, description, invalid);
		await expectFieldMessages(end, props, description, invalid);
	});

	it('adds a consumer aria-describedby to both fields after the description and error', async () => {
		addToBody('<p id="format">Month, day, year.</p>');
		const { start, end } = await setupInForm({
			description: 'Up to two weeks.',
			error: 'Choose your dates.',
			'aria-describedby': 'format'
		});

		for (const field of [start, end]) {
			await expect
				.element(field)
				.toHaveAccessibleDescription('Up to two weeks. Choose your dates. Month, day, year.');
		}
		await expect.element(group()).not.toHaveAttribute('aria-describedby');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { start, end } = await setupInForm();

		for (const field of [start, end]) {
			await expect.element(field).not.toHaveAttribute('aria-describedby');
			await expect.element(field).not.toHaveAttribute('aria-invalid');
		}
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, fields and error in that order', async () => {
		const { start, end } = await setupInForm({
			description: 'Up to two weeks.',
			error: 'Choose your dates.'
		});

		expectInDocumentOrder(
			page.getByText('Stay', { exact: true }),
			page.getByText('Up to two weeks.'),
			start,
			end,
			page.getByText('Choose your dates.')
		);
	});

	it('submits each date as YYYY-MM-DD, not the visible text, under its name', async () => {
		const { entries } = await setupInForm({ value: march });

		expect(entries()).toEqual([
			['check-in', '2026-03-12'],
			['check-out', '2026-03-15']
		]);
	});

	it('submits a range chosen from the calendar', async () => {
		const { entries } = await setupInForm({ value: march });
		await openCalendar();

		await userEvent.click(date('2026-03-20'));
		await userEvent.click(date('2026-03-22'));

		await expect.poll(entries).toEqual([
			['check-in', '2026-03-20'],
			['check-out', '2026-03-22']
		]);
	});

	it('submits empty strings without a value', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([
			['check-in', ''],
			['check-out', '']
		]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: march, disabled: true });

		expect(entries()).toEqual([]);
	});

	it('blocks submission while required, until both dates are entered', async () => {
		const { form, start, end } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		await expect.element(start).toBeInvalid();
		await expect.element(end).toBeInvalid();

		await start.fill('3/5/2026');
		await userEvent.tab();
		expect(form.checkValidity()).toBe(false);
		await end.fill('3/8/2026');
		await userEvent.tab();

		expect(form.checkValidity()).toBe(true);
	});

	it('is not required by default', async () => {
		const { form, start, end } = await setupInForm();

		expect(form.checkValidity()).toBe(true);
		await expect.element(start).not.toBeRequired();
		await expect.element(end).not.toBeRequired();
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: march, error: 'Choose a weekend.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change once', async () => {
		const { start, end, onchange, entries } = await setupInForm({ value: march });
		await chooseByTyping(end, '3/20/2026', onchange);
		await chooseByTyping(start, '3/18/2026', onchange);

		await clickReset();

		await expect.element(start).toHaveValue('03/12/2026');
		await expect.element(end).toHaveValue('03/15/2026');
		await expect.poll(entries).toEqual([
			['check-in', '2026-03-12'],
			['check-out', '2026-03-15']
		]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(march);
	});

	it('restores the initial value on a reset while the calendar is open', async () => {
		const { form, start, end, onchange, entries } = await setupInForm({ value: march });
		await chooseByTyping(end, '3/20/2026', onchange);
		await openCalendar();

		form.reset();
		await afterReset();

		await expect.element(start).toHaveValue('03/12/2026');
		await expect.element(end).toHaveValue('03/15/2026');
		expect(entries()).toEqual([
			['check-in', '2026-03-12'],
			['check-out', '2026-03-15']
		]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(march);
	});

	it('drops the first date chosen on a reset while the calendar is open', async () => {
		const { form, onchange } = await setupInForm({
			value: march,
			endPrompt: 'Now choose the check-out date'
		});
		await openCalendar();
		await userEvent.click(date('2026-03-20'));

		form.reset();
		await afterReset();

		expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
		await expect
			.element(dialog().getByText('Now choose the check-out date'))
			.not.toBeInTheDocument();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('restores an empty value on reset', async () => {
		const { start, onchange, entries } = await setupInForm();
		await chooseByTyping(start, '3/18/2026', onchange);

		await clickReset();

		await expect.element(start).toHaveValue('');
		await expect.poll(entries).toEqual([
			['check-in', ''],
			['check-out', '']
		]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith({});
	});

	it('keeps showing the dates after a reset with nothing changed', async () => {
		const { start, end, onchange } = await setupInForm({ value: march });

		await clickReset();
		await afterReset();

		await expect.element(start).toHaveValue('03/12/2026');
		await expect.element(end).toHaveValue('03/15/2026');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('shows the restored dates after a reset over unfinished text', async () => {
		const { start, end, onchange } = await setupInForm({ value: march });
		await start.fill('4/1');
		await end.fill('4/2');

		await clickReset();
		await afterReset();

		await expect.element(start).toHaveValue('03/12/2026');
		await expect.element(end).toHaveValue('03/15/2026');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, start, onchange, unmount } = await setupInForm({ value: march });
		await chooseByTyping(start, '3/10/2026', onchange);
		const element = start.element();
		await unmount();
		// Back in the form, the detached input would pass a leaked listener's form check.
		form.append(element);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, start, onchange } = await setupInForm({ value: march });
		await chooseByTyping(start, '3/10/2026', onchange);
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(start).toHaveValue('03/10/2026');
		expect(onchange).not.toHaveBeenCalled();
	});

	it.each([
		['start', start],
		['end', end]
	])('does not submit on Enter over unfinished text in the %s', async (_, field) => {
		const { onsubmit } = await setupInForm();
		await field().fill('3/5/2026');

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('does not submit on Enter over text it reverts', async () => {
		const { end, onsubmit } = await setupInForm({ value: march });
		await end.fill('3/1/2026');

		await userEvent.keyboard('{Enter}');

		await expect.element(end).toHaveValue('03/15/2026');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits on Enter once the text shows the value', async () => {
		const { end, onsubmit } = await setupInForm({ value: march });
		await end.click();

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('does not submit on the Enters that choose dates in the calendar', async () => {
		const { onsubmit } = await setupInForm({ value: march });
		await openCalendar();

		await userEvent.keyboard('{Enter}{ArrowRight}{Enter}');

		await expectClosed();
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits to and resets with the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm();
		form.id = 'booking';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(DateRangePicker, {
			target: outside,
			props: {
				...required,
				label: 'Parking',
				startLabel: 'From',
				endLabel: 'Until',
				startName: 'parking-from',
				endName: 'parking-until',
				form: 'booking',
				value: march,
				onchange
			}
		});
		const until = page.getByRole('textbox', { name: 'Until' });
		await chooseByTyping(until, '3/16/2026', onchange);
		expect(entries()).toEqual([
			['check-in', ''],
			['check-out', ''],
			['parking-from', '2026-03-12'],
			['parking-until', '2026-03-16']
		]);

		await clickReset();

		await expect.element(until).toHaveValue('03/15/2026');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(march);
	});
});

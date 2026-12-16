import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { RangeCalendar, type DateRange } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import {
	date,
	dateCells,
	dateNames,
	datesInvalid,
	drawnDates,
	namesFrom,
	selectedDates,
	tabStopCells
} from '../fixtures/calendar-dates.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { tabTo } from '../fixtures/focus.js';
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
import { hoverOutside } from '../fixtures/hover.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { rect } from '../fixtures/rect.js';
import { overrideToken } from '../fixtures/tokens.js';

type Props = Partial<ComponentProps<typeof RangeCalendar>>;

const required = {
	label: 'Stay',
	startLabel: 'Check-in',
	endLabel: 'Check-out',
	previousMonthLabel: 'Previous month',
	nextMonthLabel: 'Next month'
};

const march = { start: '2026-03-12', end: '2026-03-15' };

async function setup(props: Props = {}) {
	// The test frame only takes keyboard focus once the page has been focused.
	window.focus();
	await hoverOutside();
	const onchange = vi.fn();
	const result = await render(RangeCalendar, { ...required, month: '2026-03', onchange, ...props });
	return { ...result, grid: grid(), onchange };
}

const grid = () => page.getByRole('grid');
const root = () => grid().element().closest('.range-calendar')!;
const nextButton = () => page.getByRole('button', { name: 'Next month' });

describe('RangeCalendar', () => {
	it('shows the month in a grid named by its label and the month', async () => {
		const { grid } = await setup();

		await expect.element(grid).toHaveAccessibleName('Stay March 2026');
		await expect.element(date('2026-03-31')).toHaveTextContent('31');
	});

	it('marks every date in the range selected', async () => {
		await setup({ value: march });

		expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
	});

	it('marks a range given end first in order', async () => {
		await setup({ value: { start: '2026-03-15', end: '2026-03-12' } });

		expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
	});

	it('marks one date alone when the range has only one', async () => {
		await setup({ value: { end: '2026-03-15' } });

		expect(selectedDates()).toEqual(dateNames('2026-03-15'));
	});

	it('shows the month of the range’s first date without a month', async () => {
		const { grid } = await setup({ month: undefined, value: { start: '2025-07-04' } });

		await expect.element(grid).toHaveAccessibleName('Stay July 2025');
	});

	it('shows the month given over the month of its value', async () => {
		const { grid } = await setup({ month: '2026-05', value: march });

		await expect.element(grid).toHaveAccessibleName('Stay May 2026');
	});

	it('puts its tab stop on the range’s first date', async () => {
		await setup({ value: march });

		const tabStops = tabStopCells();
		expect(tabStops).toEqual([date('2026-03-12').element()]);
	});

	it('writes the month it shows back through bind:month', async () => {
		let month = '2026-03';
		await render(RangeCalendar, {
			...required,
			get month() {
				return month;
			},
			set month(next) {
				month = next;
			}
		});

		await nextButton().click();

		expect(month).toBe('2026-04');
	});

	it('passes its locale, week start and year labels on to the calendar', async () => {
		await setup({
			locale: 'fr',
			firstDayOfWeek: 1,
			previousYearLabel: 'Previous year',
			nextYearLabel: 'Next year'
		});

		await expect.element(grid()).toHaveAccessibleName('Stay mars 2026');
		expect(page.getByRole('columnheader').first().element()).toHaveAttribute('abbr', 'lundi');
		await expect.element(page.getByRole('button', { name: 'Next year' })).toBeVisible();
	});

	it('mirrors its layout in right-to-left text, the week running from the right', async () => {
		rightToLeftPage();
		await setup();

		const previous = rect(page.getByRole('button', { name: 'Previous month' }).element());
		expect(previous.left).toBeGreaterThan(rect(nextButton().element()).left);
		expect(rect(date('2026-03-01').element()).left).toBeGreaterThan(
			rect(date('2026-03-02').element()).left
		);
	});

	describe('choosing', () => {
		it('starts a new range at the first date chosen, without a change', async () => {
			const { onchange } = await setup({ value: march });

			await userEvent.click(date('2026-03-20'));

			expect(selectedDates()).toEqual(dateNames('2026-03-20'));
			await expect.element(date('2026-03-20')).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('ends the range at the second date chosen, writing it back through bind:value', async () => {
			let value: DateRange | undefined = march;
			const onchange = vi.fn();
			await render(RangeCalendar, {
				...required,
				month: '2026-03',
				onchange,
				get value() {
					return value;
				},
				set value(next) {
					value = next;
				}
			});
			const before = value;

			await userEvent.click(date('2026-03-20'));
			await userEvent.click(date('2026-03-24'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-20', end: '2026-03-24' });
			expect(value).toEqual({ start: '2026-03-20', end: '2026-03-24' });
			expect(value).not.toBe(before);
			expect(selectedDates()).toEqual(namesFrom('2026-03-20', '2026-03-24'));
		});

		it('puts the dates in order when the second comes first', async () => {
			const { onchange } = await setup();

			await userEvent.click(date('2026-03-24'));
			await userEvent.click(date('2026-03-20'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-20', end: '2026-03-24' });
		});

		it('takes the same date chosen twice as a range of one day', async () => {
			const { onchange } = await setup();

			await userEvent.click(date('2026-03-18'));
			await userEvent.click(date('2026-03-18'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-18', end: '2026-03-18' });
		});

		it.each(['{Enter}', ' '])('chooses the focused dates with %s', async (key) => {
			const { onchange } = await setup({ value: march });
			await tabTo(date('2026-03-12'));

			await userEvent.keyboard(`{ArrowRight}${key}{ArrowDown}${key}`);

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-13', end: '2026-03-20' });
		});

		it('ends the range in another month', async () => {
			const { onchange } = await setup({ value: march });
			await tabTo(date('2026-03-12'));

			await userEvent.keyboard('{Enter}{PageDown}{Enter}');

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-12', end: '2026-04-12' });
		});

		it('does not fire onchange when the same range is chosen again', async () => {
			const { onchange } = await setup({ value: march });

			await userEvent.click(date('2026-03-12'));
			await userEvent.click(date('2026-03-15'));

			expect(onchange).not.toHaveBeenCalled();
			expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
		});

		it('keeps the first date chosen when the parent sets a value before the second', async () => {
			const { rerender, onchange } = await setup({ value: march });
			await userEvent.click(date('2026-03-20'));

			await rerender({ value: { start: '2026-03-02', end: '2026-03-03' } });
			expect(drawnDates()).toEqual(dateNames('2026-03-20'));
			await userEvent.click(date('2026-03-24'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-20', end: '2026-03-24' });
		});

		it('shows a value set by the parent', async () => {
			const { rerender } = await setup({ value: march });

			await rerender({ value: { start: '2026-03-02', end: '2026-03-03' } });

			expect(selectedDates()).toEqual(dateNames('2026-03-02', '2026-03-03'));
		});

		it('ignores a click on a date outside min and max', async () => {
			const { onchange } = await setup({ min: '2026-03-10' });

			// Playwright waits for a disabled cell to be enabled before clicking.
			await date('2026-03-09').click({ force: true });
			expect(selectedDates()).toEqual([]);
			await userEvent.click(date('2026-03-12'));
			await date('2026-03-09').click({ force: true });
			expect(onchange).not.toHaveBeenCalled();
			await userEvent.click(date('2026-03-20'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith({ start: '2026-03-12', end: '2026-03-20' });
		});

		it('ignores clicks when disabled', async () => {
			const { onchange } = await setup({ value: march, disabled: true });

			await date('2026-03-20').click({ force: true });
			await date('2026-03-24').click({ force: true });

			expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('preview', () => {
		it('shows the range to the date hovered after the first is chosen', async () => {
			await setup({ value: march });
			await userEvent.click(date('2026-03-20'));

			await userEvent.hover(date('2026-03-24'));
			expect(drawnDates()).toEqual(namesFrom('2026-03-20', '2026-03-24'));

			await userEvent.hover(date('2026-03-17'));
			expect(drawnDates()).toEqual(namesFrom('2026-03-17', '2026-03-20'));
		});

		it('marks only the first date selected, describing the ends of the range it draws', async () => {
			await setup({ value: march });
			await userEvent.click(date('2026-03-20'));

			await userEvent.hover(date('2026-03-24'));

			expect(selectedDates()).toEqual(dateNames('2026-03-20'));
			await expect.element(date('2026-03-20')).toHaveAccessibleDescription('Check-in');
			await expect.element(date('2026-03-24')).toHaveAccessibleDescription('Check-out');
		});

		it('draws the range it previews as a selected one: its ends in the accent, the dates between in a tint of it', async () => {
			overrideToken('--ui-color-accent', 'oklch(50% 0.2 140)');
			await setup({ value: { start: '2026-03-20', end: '2026-03-24' } });
			const background = (iso: string) => getComputedStyle(date(iso).element()).backgroundColor;
			const selected = ['2026-03-20', '2026-03-22', '2026-03-24'].map(background);
			await userEvent.click(date('2026-03-02'));

			await userEvent.hover(date('2026-03-06'));

			expect(['2026-03-02', '2026-03-04', '2026-03-06'].map(background)).toEqual(selected);
		});

		it('shows the range to the date focused after the first is chosen', async () => {
			await setup();
			await tabTo(date('2026-03-01'));

			await userEvent.keyboard('{ArrowRight}{Enter}{ArrowDown}');

			expect(drawnDates()).toEqual(namesFrom('2026-03-02', '2026-03-09'));
		});

		it('shows the date chosen by keyboard alone, though the pointer rests on another', async () => {
			await setup({ value: march });
			await tabTo(date('2026-03-12'));
			await userEvent.hover(date('2026-03-20'));

			await userEvent.keyboard('{Enter}');

			expect(drawnDates()).toEqual(dateNames('2026-03-12'));
		});

		it('keeps the range to the last date hovered while the pointer crosses the headers', async () => {
			await setup();
			await userEvent.click(date('2026-03-20'));
			await userEvent.hover(date('2026-03-24'));

			await userEvent.hover(page.getByRole('columnheader').first());

			expect(drawnDates()).toEqual(namesFrom('2026-03-20', '2026-03-24'));
		});

		it('runs on to later dates with Left Arrow in right-to-left text', async () => {
			rightToLeftPage();
			await setup();
			await tabTo(date('2026-03-01'));

			await userEvent.keyboard('{Enter}{ArrowLeft}{ArrowLeft}');

			expect(drawnDates()).toEqual(namesFrom('2026-03-01', '2026-03-03'));
		});

		it('goes back to the focused date when the pointer leaves the grid', async () => {
			await setup();
			await tabTo(date('2026-03-01'));
			await userEvent.keyboard('{Enter}{ArrowRight}');
			await userEvent.hover(date('2026-03-20'));
			expect(drawnDates()).toEqual(namesFrom('2026-03-01', '2026-03-20'));

			await hoverOutside();

			expect(drawnDates()).toEqual(namesFrom('2026-03-01', '2026-03-02'));
		});

		it('stops at min and max', async () => {
			await setup({ min: '2026-03-10' });
			await userEvent.click(date('2026-03-12'));

			await userEvent.hover(date('2026-03-05'));

			expect(drawnDates()).toEqual(namesFrom('2026-03-10', '2026-03-12'));
		});

		it('shows nothing but the value on hover before the first date is chosen', async () => {
			await setup({ value: march });

			await userEvent.hover(date('2026-03-24'));

			expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
		});
	});

	describe('Escape', () => {
		it('drops the first date chosen, showing the value again', async () => {
			const { onchange } = await setup({ value: march });
			await userEvent.click(date('2026-03-20'));
			const defaultAllowed = keyDefaultAllowed();

			await userEvent.keyboard('{Escape}');

			expect(defaultAllowed()).toBe(false);
			expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
			await userEvent.click(date('2026-03-02'));
			expect(selectedDates()).toEqual(dateNames('2026-03-02'));
			expect(onchange).not.toHaveBeenCalled();
		});

		it('is left to the browser while no date is chosen, closing a dialog around it', async () => {
			const dialog = addToBody('<dialog></dialog>') as HTMLDialogElement;
			await render(RangeCalendar, {
				target: dialog,
				props: { ...required, month: '2026-03', value: march }
			});
			dialog.showModal();
			await tabTo(date('2026-03-12'));

			await userEvent.keyboard('{Enter}{Escape}');
			expect(dialog.open).toBe(true);
			await userEvent.keyboard('{Escape}');

			expect(dialog.open).toBe(false);
		});
	});

	describe('describing the range', () => {
		it('describes the first and last dates by their labels, and no date between', async () => {
			await setup({ value: march });

			await expect.element(date('2026-03-12')).toHaveAccessibleDescription('Check-in');
			await expect.element(date('2026-03-15')).toHaveAccessibleDescription('Check-out');
			await expect.element(date('2026-03-13')).not.toHaveAttribute('aria-describedby');
			await expect.element(date('2026-03-16')).not.toHaveAttribute('aria-describedby');
		});

		it('describes the ends of the range it previews', async () => {
			await setup({ value: march });
			await userEvent.click(date('2026-03-20'));

			await userEvent.hover(date('2026-03-17'));

			await expect.element(date('2026-03-17')).toHaveAccessibleDescription('Check-in');
			await expect.element(date('2026-03-20')).toHaveAccessibleDescription('Check-out');
			await expect.element(date('2026-03-12')).not.toHaveAttribute('aria-describedby');
		});

		it('describes no date without the labels', async () => {
			await setup({ value: march, startLabel: undefined, endLabel: undefined });

			for (const cell of page.getByRole('gridcell').elements()) {
				expect(cell).not.toHaveAttribute('aria-describedby');
			}
		});

		it('shows and announces endPrompt once the first date is chosen, until the second', async () => {
			await setup({ value: march, endPrompt: 'Now choose the check-out date' });
			const prompt = root().querySelector('.prompt');
			expect(prompt).toHaveAttribute('aria-live', 'polite');
			expect(prompt).not.toBeNull();
			expect(prompt).toHaveTextContent('');

			await userEvent.click(date('2026-03-20'));
			await expect.element(page.getByText('Now choose the check-out date')).toBeVisible();
			expect(prompt).toHaveTextContent('Now choose the check-out date');

			await userEvent.click(date('2026-03-24'));
			expect(prompt).toHaveTextContent('');
		});

		it('clears endPrompt on Escape', async () => {
			await setup({ endPrompt: 'Now choose the check-out date' });
			await userEvent.click(date('2026-03-20'));

			await userEvent.keyboard('{Escape}');

			await expect.element(page.getByText('Now choose the check-out date')).not.toBeInTheDocument();
		});

		it('takes no room until the first date is chosen', async () => {
			const { rerender } = await setup();
			const height = rect(root()).height;

			await rerender({ endPrompt: 'Now choose the check-out date' });

			expect(rect(root()).height).toBeCloseTo(height, 0);
		});

		it('renders no prompt without endPrompt', async () => {
			await setup();

			await userEvent.click(date('2026-03-20'));

			expect(root().querySelector('.prompt')).toBeNull();
		});
	});
});

describe('RangeCalendar attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toHaveClass('range-calendar', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		expect(grid().element()).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the grid only', async () => {
		await setup({ startName: 'from', 'data-testid': 'stay', title: 'Pick dates' });

		expect(grid().element()).toHaveAttribute('data-testid', 'stay');
		expect(grid().element()).toHaveAttribute('title', 'Pick dates');
		expect(root().querySelectorAll('[data-testid]')).toHaveLength(1);
	});

	it('binds ref to the grid', async () => {
		let ref: HTMLTableElement | null | undefined;
		await render(RangeCalendar, {
			...required,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(grid().element());
	});

	it('uses a consumer id for the grid and adds a consumer aria-labelledby', async () => {
		addToBody('<span id="where">in Lisbon</span>');
		await setup({ id: 'stay-grid', 'aria-labelledby': 'where' });

		expect(grid().element()).toHaveAttribute('id', 'stay-grid');
		await expect.element(grid()).toHaveAccessibleName('Stay March 2026 in Lisbon');
	});

	it('runs consumer handlers alongside its own', async () => {
		const onkeydown = vi.fn();
		const onfocusin = vi.fn();
		const onpointerover = vi.fn();
		const onpointerleave = vi.fn();
		await setup({ onkeydown, onfocusin, onpointerover, onpointerleave });
		await userEvent.click(date('2026-03-20'));

		await userEvent.keyboard('{ArrowRight}');
		expect(drawnDates()).toEqual(namesFrom('2026-03-20', '2026-03-21'));
		await userEvent.hover(date('2026-03-25'));
		expect(drawnDates()).toEqual(namesFrom('2026-03-20', '2026-03-25'));
		await hoverOutside();
		expect(drawnDates()).toEqual(namesFrom('2026-03-20', '2026-03-21'));
		await userEvent.keyboard('{Escape}');

		expect(selectedDates()).toEqual([]);
		expect(onkeydown).toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
		expect(onfocusin).toHaveBeenCalledWith(
			expect.objectContaining({ target: date('2026-03-21').element() })
		);
		expect(onpointerover).toHaveBeenCalledWith(
			expect.objectContaining({ target: date('2026-03-25').element() })
		);
		expect(onpointerleave).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
	});

	it('skips its own handling when a consumer handler prevents the default', async () => {
		const prevent = (event: Event) => {
			event.preventDefault();
		};
		await setup({ onkeydown: prevent, onpointerover: prevent });
		await userEvent.click(date('2026-03-20'));

		await userEvent.hover(date('2026-03-22'));
		await userEvent.keyboard('{Escape}');

		expect(drawnDates()).toEqual(dateNames('2026-03-20'));
	});
});

describe('RangeCalendar in a form', () => {
	async function setupInForm(props: Props = {}) {
		await hoverOutside();
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(RangeCalendar, {
			target: form,
			props: {
				...required,
				month: '2026-03',
				startName: 'from',
				endName: 'to',
				onchange,
				...props
			}
		});
		addFormButtons(form, 'reset', 'submit');
		const entries = () => formEntries(form);
		return { form, grid: grid(), onchange, onsubmit, entries, reset: clickReset, unmount };
	}

	it('links the description and error to the grid, marking its dates invalid', async () => {
		const props = { description: 'Up to two weeks.', error: 'Choose your dates.' };
		const { grid } = await setupInForm(props);

		await expectFieldMessages(
			grid,
			props,
			'Up to two weeks. Choose your dates.',
			true,
			date('2026-03-01')
		);
		expect(datesInvalid()).toBe(true);
	});

	it('renders the label, description, grid and error in that order', async () => {
		const { grid } = await setupInForm({ description: 'Up to two weeks.', error: 'Choose.' });

		expectInDocumentOrder(
			page.getByText('Stay', { exact: true }),
			page.getByText('Up to two weeks.'),
			grid,
			page.getByText('Choose.')
		);
	});

	it('submits each date as YYYY-MM-DD under its name', async () => {
		const { entries } = await setupInForm({ value: march });

		expect(entries()).toEqual([
			['from', '2026-03-12'],
			['to', '2026-03-15']
		]);
	});

	it('submits a range once both dates are chosen', async () => {
		const { entries } = await setupInForm({ value: march });

		await userEvent.click(date('2026-03-20'));
		expect(entries()).toEqual([
			['from', '2026-03-12'],
			['to', '2026-03-15']
		]);
		await userEvent.click(date('2026-03-24'));

		await expect.poll(entries).toEqual([
			['from', '2026-03-20'],
			['to', '2026-03-24']
		]);
	});

	it('renders no inputs for its dates without names', async () => {
		await render(RangeCalendar, { ...required, month: '2026-03', value: march });

		// Its own inputs, beside the grid; the one disabled input submits nothing, following resets.
		expect(root().querySelectorAll(':scope > input[type="hidden"]:not([disabled])')).toHaveLength(
			0
		);
	});

	it('submits empty strings without a value', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([
			['from', ''],
			['to', '']
		]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: march, disabled: true });

		expect(entries()).toEqual([]);
	});

	it('marks every date required when required', async () => {
		await setupInForm({ required: true });

		const dates = dateCells();
		for (const cell of dates) expect(cell).toHaveAttribute('aria-required', 'true');
	});

	it('blocks submission while required, until both dates are chosen', async () => {
		const { form } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);

		await userEvent.click(date('2026-03-12'));
		expect(form.checkValidity()).toBe(false);
		await userEvent.click(date('2026-03-15'));

		await expect.poll(() => form.checkValidity()).toBe(true);
	});

	it('blocks submission while required with only one date given', async () => {
		const { form } = await setupInForm({ required: true, value: { start: '2026-03-12' } });

		expect(form.checkValidity()).toBe(false);
	});

	it('is not required by default', async () => {
		const { form } = await setupInForm();

		expect(form.checkValidity()).toBe(true);
	});

	it('focuses its tab stop and shows the browser’s message when a submit finds no range', async () => {
		const { grid, onsubmit } = await setupInForm({ required: true });
		const message = requiredMessage();

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(date('2026-03-01')).toHaveFocus();
		await expect.element(grid).toHaveAccessibleDescription(message);
		expect(datesInvalid()).toBe(true);
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('keeps the browser’s message until both dates are chosen', async () => {
		const { form } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(page.getByText(requiredMessage())).toBeInTheDocument();

		await userEvent.click(date('2026-03-12'));
		await expect.element(page.getByText(requiredMessage())).toBeInTheDocument();
		await userEvent.click(date('2026-03-15'));

		await expect.element(page.getByText(requiredMessage())).not.toBeInTheDocument();
		expect(datesInvalid()).toBe(false);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: march, error: 'Too long.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial range and month on reset and reports the change once', async () => {
		const { grid, onchange, entries, reset } = await setupInForm({ value: march });
		await userEvent.click(date('2026-03-20'));
		await userEvent.click(date('2026-03-24'));
		await nextButton().click();
		onchange.mockClear();

		await reset();
		await afterReset();

		expect(entries()).toEqual([
			['from', '2026-03-12'],
			['to', '2026-03-15']
		]);
		await expect.element(grid).toHaveAccessibleName('Stay March 2026');
		expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
		expect(onchange).toHaveBeenCalledExactlyOnceWith(march);
	});

	it('clears a range chosen since mounting on reset, meeting required no longer', async () => {
		const { form, onchange, entries, reset } = await setupInForm({ required: true });
		await userEvent.click(date('2026-03-12'));
		await userEvent.click(date('2026-03-15'));
		onchange.mockClear();

		await reset();
		await afterReset();

		expect(entries()).toEqual([
			['from', ''],
			['to', '']
		]);
		expect(selectedDates()).toEqual([]);
		expect(form.checkValidity()).toBe(false);
		expect(onchange).toHaveBeenCalledExactlyOnceWith({});
	});

	it('drops a first date chosen on reset, without a change', async () => {
		const { onchange, reset } = await setupInForm({
			value: march,
			endPrompt: 'Now choose the check-out date'
		});
		await userEvent.click(date('2026-03-20'));

		await reset();
		await afterReset();

		expect(selectedDates()).toEqual(namesFrom('2026-03-12', '2026-03-15'));
		await expect.element(page.getByText('Now choose the check-out date')).not.toBeInTheDocument();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, onchange, reset, unmount } = await setupInForm({ value: march });
		await userEvent.click(date('2026-03-20'));
		await userEvent.click(date('2026-03-24'));
		onchange.mockClear();
		const control = root();
		await unmount();
		form.append(control);

		await reset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, onchange, reset } = await setupInForm({ value: march });
		await userEvent.click(date('2026-03-20'));
		await userEvent.click(date('2026-03-24'));
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await reset();
		await afterReset();

		expect(selectedDates()).toEqual(namesFrom('2026-03-20', '2026-03-24'));
		expect(onchange).not.toHaveBeenCalled();
	});

	it('does not submit on the Enters that choose dates', async () => {
		const { onsubmit } = await setupInForm();
		await tabTo(date('2026-03-01'));

		await userEvent.keyboard('{Enter}{ArrowRight}{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
		expect(selectedDates()).toEqual(namesFrom('2026-03-01', '2026-03-02'));
	});

	it('submits to, takes focus for, and resets with the form named by form, from outside it', async () => {
		const { form, entries, reset, onsubmit } = await setupInForm({ value: march });
		form.id = 'booking';
		const outside = addToBody('<div></div>') as HTMLElement;
		await render(RangeCalendar, {
			target: outside,
			props: {
				label: 'Parking',
				previousMonthLabel: 'Earlier',
				nextMonthLabel: 'Later',
				month: '2026-05',
				startName: 'park-from',
				endName: 'park-to',
				form: 'booking',
				required: true
			}
		});
		const parking = page.getByRole('grid', { name: 'Parking May 2026' });

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));
		await expect.element(date('2026-05-01')).toHaveFocus();
		expect(onsubmit).not.toHaveBeenCalled();

		await userEvent.click(parking.getByRole('gridcell', { name: 'Friday, May 8, 2026' }));
		await userEvent.click(parking.getByRole('gridcell', { name: 'Sunday, May 10, 2026' }));
		await expect.poll(entries).toEqual([
			['from', '2026-03-12'],
			['to', '2026-03-15'],
			['park-from', '2026-05-08'],
			['park-to', '2026-05-10']
		]);

		await reset();
		await afterReset();
		expect(entries()).toEqual([
			['from', '2026-03-12'],
			['to', '2026-03-15'],
			['park-from', ''],
			['park-to', '']
		]);
	});
});

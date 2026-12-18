import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { DatePicker, type DatePickerProps } from '#lib';
import { addToBody } from '../fixtures/add-to-body.js';
import { date, today } from '../fixtures/calendar-dates.js';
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
import { overrideToken } from '../fixtures/tokens.js';

type Props = Partial<ComponentProps<typeof DatePicker>>;

const required = {
	label: 'Due date',
	buttonLabel: 'Choose date',
	previousMonthLabel: 'Previous month',
	nextMonthLabel: 'Next month'
};

async function setup(props: Props = {}) {
	const onchange = vi.fn();
	const result = await render(DatePicker, { ...required, onchange, ...props });
	return { ...result, input: input(), button: button(), onchange };
}

const input = () => page.getByRole('textbox', { name: 'Due date' });
const button = () => page.getByRole('button', { name: 'Choose date' });
const dialog = () => page.getByRole('dialog', { name: 'Due date' });
const grid = () => page.getByRole('grid');

async function openCalendar() {
	await userEvent.click(button());
	await expect.element(dialog()).toBeVisible();
}

describe('DatePicker', () => {
	it('lays out and frames its control as every field does, whatever a consumer passes', async () => {
		// A consumer's attribute can't take the frame away.
		const { input } = await setup({ 'data-ui-field-input': null });

		expectFieldLayout(input.element().closest('.date-picker')!);
		expectFieldFrame(input.element());
	});

	it('draws the focus ring every field does for keyboard focus', async () => {
		const { input } = await setup();

		await expectFieldFocusRing(input);
	});

	it('shows its value in the input, as the locale writes dates', async () => {
		const { input } = await setup({ value: '2026-03-12' });

		await expect.element(input).toHaveValue('03/12/2026');
		await expect.element(input).toHaveAttribute('type', 'text');
	});

	it('shows nothing in the input without a value', async () => {
		const { input } = await setup();

		await expect.element(input).toHaveValue('');
	});

	it('writes its value in the numeric form of its locale', async () => {
		const { input } = await setup({ value: '2026-03-12', locale: 'de' });

		await expect.element(input).toHaveValue('12.03.2026');
	});

	it('rewrites its value, and reads typed dates, in a locale set by the parent', async () => {
		const { input, onchange, rerender } = await setup({ value: '2026-03-12' });

		await rerender({ locale: 'de' });
		await expect.element(input).toHaveValue('12.03.2026');
		await input.fill('5.3.2026');
		await userEvent.tab();

		expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-05');
	});

	it('shows a value set by the parent', async () => {
		const { input, rerender } = await setup({ value: '2026-03-12' });

		await rerender({ value: '2026-04-01' });

		await expect.element(input).toHaveValue('04/01/2026');
	});

	it('writes a typed date back through bind:value', async () => {
		let bound: string | undefined = '2026-03-12';
		await render(DatePicker, {
			...required,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});

		await input().fill('4/1/2026');
		await userEvent.tab();

		expect(bound).toBe('2026-04-01');
	});

	it('has a button beside the input that opens a dialog, which never submits', async () => {
		const { button } = await setup();

		await expect.element(button).toHaveAttribute('type', 'button');
		await expect.element(button).toHaveAttribute('aria-haspopup', 'dialog');
		await expectClosed();
	});

	describe('button name', () => {
		const changeButtonLabel = (date: string) => `Change date, ${date}`;

		it('names the button after the selected date with changeButtonLabel', async () => {
			await setup({ value: '2026-03-12', changeButtonLabel });

			await expect
				.element(page.getByRole('button', { name: 'Change date, Thursday, March 12, 2026' }))
				.toHaveAttribute('aria-haspopup', 'dialog');
			await expect.element(button()).not.toBeInTheDocument();
		});

		it('renames the button after a date chosen from the calendar', async () => {
			await setup({ value: '2026-03-12', changeButtonLabel });
			await userEvent.click(page.getByRole('button', { name: /^Change date/ }));

			await userEvent.click(date('2026-03-20'));

			await expect
				.element(page.getByRole('button', { name: 'Change date, Friday, March 20, 2026' }))
				.toHaveFocus();
		});

		it('writes the date in the button name in its locale', async () => {
			await setup({ value: '2026-03-12', locale: 'fr', changeButtonLabel });

			await expect
				.element(page.getByRole('button', { name: 'Change date, jeudi 12 mars 2026' }))
				.toBeVisible();
		});

		it.each([
			['without a date', { changeButtonLabel }],
			['without changeButtonLabel', { value: '2026-03-12' }],
			['for a value that names no date', { value: '2026-02-30', changeButtonLabel }]
		])('keeps buttonLabel %s', async (_, props) => {
			const { button } = await setup(props);

			await expect.element(button).toBeVisible();
		});
	});

	describe('typing', () => {
		it('takes a typed date once the input loses focus, writing it in full', async () => {
			const { input, onchange } = await setup();

			await input.fill('3/5/2026');
			expect(onchange).not.toHaveBeenCalled();
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-05');
			await expect.element(input).toHaveValue('03/05/2026');
		});

		it('reads dates typed in the order of its locale', async () => {
			const { input, onchange } = await setup({ locale: 'de' });

			await input.fill('5.3.2026');
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-05');
			await expect.element(input).toHaveValue('05.03.2026');
		});

		it.each([
			['text that names no date', '13/45/2026'],
			['a date before min', '03/01/2026'],
			['a date after max', '03/31/2026']
		])('reverts %s when the input loses focus', async (_, text) => {
			const { input, onchange } = await setup({
				value: '2026-03-12',
				min: '2026-03-10',
				max: '2026-03-20'
			});

			await input.fill(text);
			await userEvent.tab();

			await expect.element(input).toHaveValue('03/12/2026');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves a value that names no date alone when the input loses focus untouched', async () => {
			const { input, onchange } = await setup({ value: '2026-02-30' });

			await input.click();
			await userEvent.tab();

			expect(onchange).not.toHaveBeenCalled();
		});

		it('clears the value when the input is emptied', async () => {
			const { input, onchange } = await setup({ value: '2026-03-12' });

			await input.fill('');
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
		});

		it('does not fire onchange when the typed date is the current value', async () => {
			const { input, onchange } = await setup({ value: '2026-03-12' });

			await input.fill('3/12/2026');
			await userEvent.tab();

			expect(onchange).not.toHaveBeenCalled();
			await expect.element(input).toHaveValue('03/12/2026');
		});

		it('takes a typed date on Enter', async () => {
			const { input, onchange } = await setup();

			await input.fill('3/5/2026');
			await userEvent.keyboard('{Enter}');

			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-05');
			await expect.element(input).toHaveValue('03/05/2026');
			await expect.element(input).toHaveFocus();
		});
	});

	describe('opening', () => {
		it('opens a modal dialog named by its label, holding the calendar', async () => {
			await setup({ value: '2026-03-12' });

			await openCalendar();

			await expect.element(dialog()).toHaveAttribute('aria-modal', 'true');
			expect(dialog().element().matches(':modal')).toBe(true);
			await expect.element(grid()).toHaveAccessibleName('Due date March 2026');
		});

		it('focuses the selected date, in its month', async () => {
			await setup({ value: '2025-07-04' });

			await openCalendar();

			await expect.element(date('2025-07-04')).toHaveFocus();
			await expect.element(date('2025-07-04')).toHaveAttribute('aria-selected', 'true');
		});

		it('focuses today without a value', async () => {
			today('2027-08-18');
			await setup();

			await openCalendar();

			await expect.element(date('2027-08-18')).toHaveFocus();
		});

		it('focuses the earliest date it allows when today is before min', async () => {
			today('2027-08-18');
			await setup({ min: '2027-08-20' });

			await openCalendar();

			await expect.element(date('2027-08-20')).toHaveFocus();
		});

		it.each([
			['min, when today falls in an earlier month', { min: '2027-10-05' }, '2027-10-05'],
			['max, when today falls in a later month', { max: '2027-06-10' }, '2027-06-10'],
			['max, when today is after it in its month', { max: '2027-08-15' }, '2027-08-15']
		])('opens on and focuses %s', async (_, bounds, focused) => {
			today('2027-08-18');
			await setup(bounds);

			await openCalendar();

			await expect.element(date(focused)).toHaveFocus();
		});

		it('opens on today for a value that names no date', async () => {
			today('2027-08-18');
			await setup({ value: '2026-02-30' });

			await openCalendar();

			await expect.element(date('2027-08-18')).toHaveFocus();
		});

		it.each(['{Enter}', ' '])('opens from the keyboard with %s on the button', async (key) => {
			const { button } = await setup({ value: '2026-03-12' });
			await tabTo(button);

			await userEvent.keyboard(key);

			await expect.element(dialog()).toBeVisible();
			await expect.element(date('2026-03-12')).toHaveFocus();
		});

		it('opens on the month of a value set since the last time it opened', async () => {
			const { rerender } = await setup({ value: '2026-03-12' });
			await openCalendar();
			await userEvent.keyboard('{PageDown}{Escape}');
			await expectClosed();

			await rerender({ value: '2026-09-02' });
			await openCalendar();

			await expect.element(date('2026-09-02')).toHaveFocus();
		});

		it('passes its locale, week start, bounds and year labels on to the calendar', async () => {
			await setup({
				value: '2026-03-12',
				locale: 'fr',
				firstDayOfWeek: 1,
				min: '2026-03-10',
				max: '2026-03-20',
				previousYearLabel: 'Previous year',
				nextYearLabel: 'Next year'
			});

			await openCalendar();

			await expect.element(grid()).toHaveAccessibleName('Due date mars 2026');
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

		it('opens directly below the field, aligned to its start', async () => {
			await setup();

			await openCalendar();

			const field = rect(input().element());
			const popup = rect(dialog().element());
			expect(popup.top - field.bottom).toBeCloseTo(4);
			expect(popup.left).toBeCloseTo(field.left);
		});

		it('opens above the field near the bottom of the viewport', async () => {
			const target = addToBody(
				'<div style="position: fixed; inset-inline: 0; inset-block-end: 1rem"></div>'
			);
			await render(DatePicker, { target: target as HTMLElement, props: required });

			await openCalendar();

			expect(rect(dialog().element()).bottom).toBeLessThanOrEqual(rect(input().element()).top);
		});

		it('keeps its full width beside a field near the inline end of the viewport', async () => {
			await setup();
			await openCalendar();
			const width = rect(dialog().element()).width;
			await userEvent.keyboard('{Escape}');
			await expectClosed();
			const target = addToBody('<div style="position: fixed; inset-inline-end: 1rem"></div>');
			await render(DatePicker, {
				target: target as HTMLElement,
				props: { ...required, label: 'Paid on' }
			});

			await userEvent.click(page.getByRole('button', { name: 'Choose date' }).last());

			const opened = page.getByRole('dialog', { name: 'Paid on' });
			await expect.element(opened).toBeVisible();
			expect(rect(opened.element()).width).toBeCloseTo(width, 0);
		});

		it('aligns to the start of the field on a right-to-left page', async () => {
			rightToLeftPage();
			await setup();

			await openCalendar();

			expect(rect(dialog().element()).right).toBeCloseTo(rect(input().element()).right);
		});
	});

	describe('choosing', () => {
		it('selects a clicked date, closes, and returns focus to the button', async () => {
			const { input, button, onchange } = await setup({ value: '2026-03-12' });
			await openCalendar();

			await userEvent.click(date('2026-03-20'));

			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-20');
			await expect.element(input).toHaveValue('03/20/2026');
			await expectClosed();
			await expect.element(button).toHaveFocus();
		});

		it.each(['{Enter}', ' '])('selects the focused date with %s and closes', async (key) => {
			const { input, button, onchange } = await setup({ value: '2026-03-12' });
			await openCalendar();

			await userEvent.keyboard(`{ArrowRight}{ArrowDown}${key}`);

			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-20');
			await expect.element(input).toHaveValue('03/20/2026');
			await expectClosed();
			await expect.element(button).toHaveFocus();
		});

		it('selects a date in another month', async () => {
			const { onchange } = await setup({ value: '2026-03-12' });
			await openCalendar();

			await userEvent.keyboard('{PageDown}{Enter}');

			expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-04-12');
		});

		it.each([
			['a click', () => userEvent.click(date('2026-03-12'))],
			['Enter', () => userEvent.keyboard('{Enter}')]
		])(
			'closes on the selected date chosen again by %s, without firing onchange',
			async (_, choose) => {
				const { button, onchange } = await setup({ value: '2026-03-12' });
				await openCalendar();

				await choose();

				await expectClosed();
				await expect.element(button).toHaveFocus();
				expect(onchange).not.toHaveBeenCalled();
			}
		);

		it('returns focus to the button after a click that did not focus it', async () => {
			const { button } = await setup({ value: '2026-03-12' });

			// A click focuses no button in Safari on macOS; userEvent.click focuses in every engine.
			(button.element() as HTMLButtonElement).click();
			await expect.element(dialog()).toBeVisible();
			await userEvent.keyboard('{Escape}');

			await expectClosed();
			await expect.element(button).toHaveFocus();
		});

		it('stays open on a click or Enter on a date outside min and max', async () => {
			const { onchange } = await setup({ value: '2026-03-12', min: '2026-03-10' });
			await openCalendar();

			// Playwright waits for a disabled cell to be enabled before clicking.
			await date('2026-03-09').click({ force: true });
			await expect.element(dialog()).toBeVisible();
			await userEvent.keyboard('{Enter}');

			await expect.element(dialog()).toBeVisible();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Enter with a modifier key to the browser', async () => {
			const { onchange } = await setup({ value: '2026-03-12' });
			await openCalendar();
			const defaultAllowed = keyDefaultAllowed();

			await userEvent.keyboard('{ArrowRight}{Control>}{Enter}{/Control}');

			expect(defaultAllowed()).toBe(true);
			await expect.element(dialog()).toBeVisible();
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('closing', () => {
		it('closes on Escape without a change, returning focus to the button', async () => {
			const { button, onchange } = await setup({ value: '2026-03-12' });
			await openCalendar();

			await userEvent.keyboard('{ArrowRight}{Escape}');

			await expectClosed();
			await expect.element(button).toHaveFocus();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('closes on a click outside it', async () => {
			const { onchange } = await setup({ value: '2026-03-12' });
			await openCalendar();

			const { right, top } = rect(dialog().element());

			// userEvent.click aims only at an element, and the page under the backdrop is inert.
			await commands.dragPointer([{ x: right + 40, y: top + 20 }]);

			await expectClosed();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stays open when a press inside it is released outside it', async () => {
			const { onchange } = await setup({ value: '2026-03-12' });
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
			const { onchange } = await setup({ value: '2026-03-12' });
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
			const { onchange } = await setup({ value: '2026-03-12' });
			await openCalendar();

			// Assistive technology clicks without pressing a pointer, which userEvent can't produce.
			(dialog().element() as HTMLDialogElement).click();

			await expect.element(dialog()).toBeVisible();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stays open on a click inside it that misses the dates', async () => {
			await setup({ value: '2026-03-12' });
			await openCalendar();

			await userEvent.click(page.getByText('March 2026'));

			await expect.element(dialog()).toBeVisible();
		});

		it('closes from a close button, given its text', async () => {
			const { button, onchange } = await setup({ value: '2026-03-12', closeLabel: 'Cancel' });
			await openCalendar();
			const close = page.getByRole('button', { name: 'Cancel' });
			await expect.element(close).toHaveAttribute('type', 'button');
			expect(rect(close.element()).right).toBeCloseTo(
				rect(grid().element().parentElement!).right,
				0
			);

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
			await setup({ value: '2026-03-12', closeLabel: 'Cancel' });
			await openCalendar();

			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'Cancel' })).toHaveFocus();
			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'Previous month' })).toHaveFocus();
		});

		it('opens again after closing', async () => {
			await setup({ value: '2026-03-12' });
			await openCalendar();
			await userEvent.keyboard('{Escape}');
			await expectClosed();

			await openCalendar();

			await expect.element(date('2026-03-12')).toHaveFocus();
		});
	});

	describe('disabled', () => {
		it('disables the input and the button', async () => {
			const { input, button } = await setup({ disabled: true, value: '2026-03-12' });

			await expect.element(input).toBeDisabled();
			await expect.element(button).toBeDisabled();
		});

		it('fades out', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			const { input, button } = await setup({ disabled: true });

			expect(getComputedStyle(input.element()).opacity).toBe('0.3');
			expect(getComputedStyle(button.element()).opacity).toBe('0.3');
		});
	});

	describe('styles', () => {
		it('draws the input border with --ui-color-danger given an error', async () => {
			const { input } = await setup({ error: 'Choose a date.' });
			const border = () => getComputedStyle(input.element()).borderTopColor;
			expect(border()).toBe('oklch(0.52 0.2 27)');

			overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');

			expect(border()).toBe('oklch(0.5 0.2 140)');
		});

		it('takes the dark token values in a dark color-scheme subtree', async () => {
			const { container, input } = await setup({ error: 'Choose a date.' });

			container.style.colorScheme = 'dark';

			expect(getComputedStyle(input.element()).borderTopColor).toBe('oklch(0.72 0.16 27)');
		});

		it('styles itself and its dialog with the design tokens, which consumers can override', async () => {
			const { input } = await setup();
			await openCalendar();
			const radii = () =>
				[input, dialog()].map((part) => getComputedStyle(part.element()).borderTopLeftRadius);
			expect(radii()).toEqual(['6px', '6px']);

			overrideToken('--ui-radius-md', '12px');

			expect(radii()).toEqual(['12px', '12px']);
		});

		it('takes its minimum width from --ui-field-min-inline-size', async () => {
			overrideToken('--ui-field-min-inline-size', '20rem');
			const { input } = await setup({ style: 'inline-size: fit-content' });

			expect(rect(input.element()).width).toBe(320);
		});

		it('puts the button inside the input at its end, clear of the text', async () => {
			const { input, button } = await setup();

			const field = rect(input.element());
			const trigger = rect(button.element());
			expect(trigger.right).toBeLessThanOrEqual(field.right);
			expect(field.right - trigger.right).toBeLessThan(8);
			const padding = parseFloat(getComputedStyle(input.element()).paddingRight);
			expect(field.right - padding).toBeLessThanOrEqual(trigger.left);
		});

		it('mirrors its layout in right-to-left text', async () => {
			rightToLeftPage();
			const { input, button } = await setup();

			const field = rect(input.element());
			const trigger = rect(button.element());
			expect(trigger.left).toBeGreaterThanOrEqual(field.left);
			expect(trigger.left - field.left).toBeLessThan(8);
			const padding = parseFloat(getComputedStyle(input.element()).paddingLeft);
			expect(field.left + padding).toBeGreaterThanOrEqual(trigger.right);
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

describe('DatePicker attributes', () => {
	const root = () => input().element().closest('.date-picker');
	const hiddenInput = () => root()!.querySelector('input[type="hidden"]');

	it('puts class and style on the root, alongside its own class', async () => {
		const { input } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toContainElement(input.element());
		expect(root()).toHaveClass('date-picker', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()!).width).toBe('480px');
		await expect.element(input).not.toHaveClass('wide');
		await expect.element(input).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block; min-width: 0 }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()!).display).toBe('block');
		expect(getComputedStyle(root()!).minWidth).toBe('0px');
	});

	it('passes other attributes to the visible input only', async () => {
		const { input, button } = await setup({
			name: 'due',
			'data-testid': 'due',
			placeholder: 'MM/DD/YYYY',
			title: 'Pick a date'
		});

		await expect.element(input).toHaveAttribute('data-testid', 'due');
		await expect.element(input).toHaveAttribute('placeholder', 'MM/DD/YYYY');
		await expect.element(input).toHaveAttribute('title', 'Pick a date');
		expect(root()).not.toHaveAttribute('data-testid');
		await expect.element(button).not.toHaveAttribute('data-testid');
		expect(hiddenInput()).not.toHaveAttribute('data-testid');
		expect(hiddenInput()).not.toHaveAttribute('title');
	});

	it('binds ref to the visible input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(DatePicker, {
			...required,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(input().element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<DatePickerProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'date' },
			// @ts-expect-error `autocomplete` is owned.
			{ autocomplete: 'on' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		const { input } = await setup(
			Object.assign({ value: '2026-03-12' }, ...owned) as Partial<DatePickerProps>
		);

		await expect.element(input).toHaveAttribute('type', 'text');
		await expect.element(input).toHaveAttribute('autocomplete', 'off');
		await expect.element(input).not.toHaveAttribute('aria-invalid');
		await expect.element(input).toHaveValue('03/12/2026');
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { input } = await setup({ id: 'due-date' });

		await expect.element(input).toHaveAttribute('id', 'due-date');
		await expect.element(input).toHaveAccessibleName('Due date');
	});

	it('runs a consumer oninput and onblur before its own', async () => {
		const oninput = vi.fn();
		const onblur = vi.fn();
		const { input, onchange } = await setup({ oninput, onblur });

		await input.fill('3/5/2026');
		await userEvent.tab();

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(onblur.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-05');
	});

	it('runs a consumer onkeydown alongside its own', async () => {
		const onkeydown = vi.fn();
		const { input, onchange } = await setup({ onkeydown });
		await input.fill('3/5/2026');

		await userEvent.keyboard('{Enter}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'Enter' }));
		expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-05');
	});

	it('skips its own handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			event.preventDefault();
		});
		const { input, onchange } = await setup({ onkeydown });
		await input.fill('3/5/2026');

		await userEvent.keyboard('{Enter}');

		expect(onchange).not.toHaveBeenCalled();
		await expect.element(input).toHaveValue('3/5/2026');
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { input } = await setup({ onfocus });

		await input.click();

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('DatePicker in a form', () => {
	async function setupInForm(props: Props = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(DatePicker, {
			target: form,
			props: { ...required, name: 'due', onchange, ...props }
		});
		addFormButtons(form, 'reset');
		const entries = () => formEntries(form);
		return { form, input: input(), onchange, onsubmit, entries, unmount };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Pick a weekday.', error: 'Choose a date.' },
			'Pick a weekday. Choose a date.',
			true
		],
		['description only', { description: 'Pick a weekday.' }, 'Pick a weekday.', false],
		['error only', { error: 'Choose a date.' }, 'Choose a date.', true]
	])('links the %s to the input', async (_, props, description, invalid) => {
		const { input } = await setupInForm(props);

		await expectFieldMessages(input, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="format">Month, day, year.</p>');
		const { input } = await setupInForm({
			description: 'Pick a weekday.',
			error: 'Choose a date.',
			'aria-describedby': 'format'
		});

		await expect
			.element(input)
			.toHaveAccessibleDescription('Pick a weekday. Choose a date. Month, day, year.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { input } = await setupInForm();

		await expect.element(input).not.toHaveAttribute('aria-describedby');
		await expect.element(input).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, input and error in that order', async () => {
		const { input } = await setupInForm({
			description: 'Pick a weekday.',
			error: 'Choose a date.'
		});

		expectInDocumentOrder(
			page.getByText('Due date', { exact: true }),
			page.getByText('Pick a weekday.'),
			input,
			page.getByText('Choose a date.')
		);
	});

	it('submits the value as YYYY-MM-DD, not the visible text, under its name', async () => {
		const { entries } = await setupInForm({ value: '2026-03-12' });

		expect(entries()).toEqual([['due', '2026-03-12']]);
	});

	it('submits a date chosen from the calendar', async () => {
		const { entries } = await setupInForm({ value: '2026-03-12' });
		await openCalendar();

		await userEvent.click(date('2026-03-20'));

		await expect.poll(entries).toEqual([['due', '2026-03-20']]);
	});

	it('keeps submitting a value that names no date after focus passes through', async () => {
		const { input, entries } = await setupInForm({ value: '2026-02-30' });

		await input.click();
		await userEvent.tab();

		expect(entries()).toEqual([['due', '2026-02-30']]);
	});

	it('submits an empty string without a value', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['due', '']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: '2026-03-12', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('blocks submission while required and empty', async () => {
		const { form, input } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		await expect.element(input).toBeInvalid();

		await input.fill('3/5/2026');
		await userEvent.tab();

		expect(form.checkValidity()).toBe(true);
	});

	it('is not required by default', async () => {
		const { form, input } = await setupInForm();

		expect(form.checkValidity()).toBe(true);
		await expect.element(input).not.toBeRequired();
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: '2026-03-12', error: 'Choose a weekday.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { input, onchange, entries } = await setupInForm({ value: '2026-03-12' });
		await chooseByTyping(input, '4/1/2026', onchange);

		await clickReset();

		await expect.element(input).toHaveValue('03/12/2026');
		await expect.poll(entries).toEqual([['due', '2026-03-12']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-12');
	});

	it('restores the initial value on a reset while the calendar is open', async () => {
		const { form, input, onchange, entries } = await setupInForm({ value: '2026-03-12' });
		await chooseByTyping(input, '4/1/2026', onchange);
		await openCalendar();

		form.reset();
		await afterReset();

		await expect.element(input).toHaveValue('03/12/2026');
		// The calendar still shows April, the month it opened on, where nothing is selected now.
		await expect.element(date('2026-04-01')).not.toHaveAttribute('aria-selected');
		expect(entries()).toEqual([['due', '2026-03-12']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-12');
	});

	it('keeps showing the date after a reset with nothing changed', async () => {
		const { input, onchange } = await setupInForm({ value: '2026-03-12' });

		await clickReset();
		await afterReset();

		await expect.element(input).toHaveValue('03/12/2026');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('shows the restored date after a reset over unfinished text', async () => {
		const { input, onchange } = await setupInForm({ value: '2026-03-12' });
		await input.fill('4/1');

		await clickReset();
		await afterReset();

		await expect.element(input).toHaveValue('03/12/2026');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, input, onchange, unmount } = await setupInForm({ value: '2026-03-12' });
		await chooseByTyping(input, '4/1/2026', onchange);
		const element = input.element();
		await unmount();
		// Back in the form, the detached input would pass a leaked listener's form check.
		form.append(element);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, input, onchange } = await setupInForm({ value: '2026-03-12' });
		await chooseByTyping(input, '4/1/2026', onchange);
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(input).toHaveValue('04/01/2026');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('does not submit on Enter over unfinished text', async () => {
		const { input, onsubmit } = await setupInForm();
		await input.fill('3/5/2026');

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('does not submit on Enter over text it reverts', async () => {
		const { input, onsubmit } = await setupInForm({ value: '2026-03-12', required: true });
		await input.fill('soon');

		await userEvent.keyboard('{Enter}');

		await expect.element(input).toHaveValue('03/12/2026');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits on Enter once the text shows the value', async () => {
		const { input, onsubmit } = await setupInForm({ value: '2026-03-12' });
		await input.click();

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('does not submit on the Enter that chooses a date in the calendar', async () => {
		const { onsubmit } = await setupInForm({ value: '2026-03-12' });
		await openCalendar();

		await userEvent.keyboard('{Enter}');

		await expectClosed();
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits to and resets with the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm();
		form.id = 'invoice';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(DatePicker, {
			target: outside,
			props: {
				...required,
				label: 'Paid on',
				name: 'paid',
				form: 'invoice',
				value: '2026-03-01',
				onchange
			}
		});
		const paid = page.getByRole('textbox', { name: 'Paid on' });
		await chooseByTyping(paid, '3/2/2026', onchange);
		expect(entries()).toEqual([
			['due', ''],
			['paid', '2026-03-02']
		]);

		await clickReset();

		await expect.element(paid).toHaveValue('03/01/2026');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('2026-03-01');
	});
});

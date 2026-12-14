import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { NumberField, type NumberFieldProps } from '#lib';
import {
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody, betweenButtons } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	formEntries,
	formOnPage
} from '../fixtures/form.js';
import { rect, textRect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { forceColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';
import { frames } from '../fixtures/wait.js';

const buttonLabels = { decrementLabel: 'Fewer', incrementLabel: 'More' };

async function setup(props: Partial<ComponentProps<typeof NumberField>> = {}) {
	const onchange = vi.fn();
	const result = await render(NumberField, { label: 'Quantity', onchange, ...props });
	const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
	return { ...result, quantity, onchange, ...parts(quantity) };
}

/** The field's parts, reached from its input. */
function parts(quantity: Locator) {
	const root = () => quantity.element().closest('.number-field')!;
	const control = () => quantity.element().closest('.control')!;
	const decrement = page.getByRole('button', { name: 'Fewer' });
	const increment = page.getByRole('button', { name: 'More' });
	return { root, control, decrement, increment };
}

const inputOf = (field: Locator) => field.element() as HTMLInputElement;

describe('NumberField', () => {
	it('is an empty spinbutton named by its label, with no value or bounds', async () => {
		const { quantity } = await setup();

		await expect.element(quantity).toHaveAccessibleName('Quantity');
		await expect.element(quantity).toHaveValue('');
		await expect.element(quantity).toHaveAttribute('type', 'text');
		await expect.element(quantity).not.toHaveAttribute('aria-valuenow');
		await expect.element(quantity).not.toHaveAttribute('aria-valuemin');
		await expect.element(quantity).not.toHaveAttribute('aria-valuemax');
		await expect.element(page.getByText('Quantity')).toBeVisible();
	});

	it('shows its value and announces it within its range', async () => {
		const { quantity } = await setup({ value: 4, min: 1, max: 9 });

		await expect.element(quantity).toHaveValue('4');
		await expect.element(quantity).toHaveAttribute('aria-valuenow', '4');
		await expect.element(quantity).toHaveAttribute('aria-valuemin', '1');
		await expect.element(quantity).toHaveAttribute('aria-valuemax', '9');
	});

	it('shows a value outside its range as it is', async () => {
		const { quantity } = await setup({ value: 50, min: 1, max: 9 });

		await expect.element(quantity).toHaveValue('50');
		await expect.element(quantity).toHaveAttribute('aria-valuenow', '50');
	});

	it('marks a value outside its range invalid, from the parent or typed, until it is moved in', async () => {
		const { quantity, control, rerender } = await setup({ value: 50, min: 1, max: 9 });
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');
		await expect.element(quantity).toHaveAttribute('aria-invalid', 'true');
		expect(getComputedStyle(control()).borderTopColor).toBe('oklch(0.5 0.2 30)');

		await rerender({ value: 0 });
		await expect.element(quantity).toHaveAttribute('aria-invalid', 'true');

		await quantity.fill('5');
		await expect.element(quantity).not.toHaveAttribute('aria-invalid');

		await quantity.fill('10');
		await expect.element(quantity).toHaveAttribute('aria-invalid', 'true');

		await userEvent.tab();
		await expect.element(quantity).toHaveValue('9');
		await expect.element(quantity).not.toHaveAttribute('aria-invalid');
	});

	it('dashes the border of an invalid field in forced colors mode, where its color is lost', async () => {
		await forceColors();
		const { control, rerender } = await setup({ value: 50, min: 1, max: 9 });
		expect(getComputedStyle(control()).borderTopStyle).toBe('dashed');

		await rerender({ value: 5 });

		expect(getComputedStyle(control()).borderTopStyle).toBe('solid');
	});

	it('announces a consumer aria-valuetext in place of the number', async () => {
		const { quantity } = await setup({ value: 4, 'aria-valuetext': '4 tickets' });

		await expect.element(quantity).toHaveAttribute('aria-valuetext', '4 tickets');
	});

	it('shows a value that is not a finite number as empty', async () => {
		const { quantity } = await setup({ value: NaN });

		await expect.element(quantity).toHaveValue('');
		await expect.element(quantity).not.toHaveAttribute('aria-valuenow');
	});

	it('is in the tab order', async () => {
		const { quantity } = await setup();

		await focusByTab(quantity);
	});

	it('focuses the input when its label is clicked', async () => {
		const { quantity } = await setup();

		await userEvent.click(page.getByText('Quantity'));

		await expect.element(quantity).toHaveFocus();
	});

	describe('typing', () => {
		it('takes a typed number, reporting each change', async () => {
			const { quantity, onchange } = await setup();
			await focusByTab(quantity);

			await userEvent.keyboard('12');

			await expect.element(quantity).toHaveValue('12');
			await expect.element(quantity).toHaveAttribute('aria-valuenow', '12');
			expect(onchange.mock.calls).toEqual([[1], [12]]);
		});

		it('keeps text on its way to a number as typed, holding the number it spells so far', async () => {
			const { quantity, onchange } = await setup();
			await focusByTab(quantity);

			await userEvent.keyboard('-1.');

			await expect.element(quantity).toHaveValue('-1.');
			await expect.element(quantity).toHaveAttribute('aria-valuenow', '-1');
			expect(onchange.mock.calls).toEqual([[-1]]);
		});

		it('holds no value while the text is not a number, as a native number input does', async () => {
			const { quantity, onchange } = await setup({ value: 4 });
			await focusByTab(quantity);

			await userEvent.keyboard('{End}x');

			await expect.element(quantity).toHaveValue('4x');
			await expect.element(quantity).not.toHaveAttribute('aria-valuenow');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
		});

		it('reports clearing the field as no value', async () => {
			const { quantity, onchange } = await setup({ value: 4 });
			await focusByTab(quantity);

			await userEvent.keyboard('{End}{Backspace}');

			await expect.element(quantity).toHaveValue('');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
		});

		it('does not report typing that spells the same number', async () => {
			const { quantity, onchange } = await setup({ value: 4 });
			await focusByTab(quantity);

			await userEvent.keyboard('{End}.0');

			await expect.element(quantity).toHaveValue('4.0');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('keeps a typed value outside its range until the field is left', async () => {
			const { quantity, onchange } = await setup({ min: 10, max: 90 });
			await focusByTab(quantity);

			await userEvent.keyboard('5');

			await expect.element(quantity).toHaveValue('5');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(5);
		});
	});

	describe('leaving the field', () => {
		it('moves a typed value into its range and shows it', async () => {
			const { quantity, onchange } = await setup({ min: 1, max: 9 });
			await quantity.fill('50');
			onchange.mockClear();

			await userEvent.tab();

			await expect.element(quantity).toHaveValue('9');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(9);
		});

		it('snaps a typed value to the nearest step given one', async () => {
			const { quantity, onchange } = await setup({ min: 0, step: 5 });
			await quantity.fill('13');
			onchange.mockClear();

			await userEvent.tab();

			await expect.element(quantity).toHaveValue('15');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(15);
		});

		it('keeps a typed value off the steps when no step is given', async () => {
			const { quantity, onchange } = await setup({ min: 0, max: 10 });
			await quantity.fill('2.5');
			onchange.mockClear();

			await userEvent.tab();

			await expect.element(quantity).toHaveValue('2.5');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('rewrites the text to the number it spells', async () => {
			const { quantity, onchange } = await setup();
			await quantity.fill('+07.50');
			onchange.mockClear();

			await userEvent.tab();

			await expect.element(quantity).toHaveValue('7.5');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('clears text that is not a number', async () => {
			const { quantity, onchange } = await setup({ value: 4 });
			await quantity.fill('four');
			onchange.mockClear();

			await userEvent.tab();

			await expect.element(quantity).toHaveValue('');
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('keyboard', () => {
		it('steps up and down by 1 without a step', async () => {
			const { quantity, onchange } = await setup({ value: 4 });
			await focusByTab(quantity);

			await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');

			await expect.element(quantity).toHaveValue('5');
			await expect.element(quantity).toHaveAttribute('aria-valuenow', '5');
			expect(onchange.mock.calls).toEqual([[5], [6], [5]]);
		});

		it('steps by its step, and Page Up and Page Down by ten steps', async () => {
			const { quantity } = await setup({ value: 50, step: 0.5 });
			await focusByTab(quantity);

			await userEvent.keyboard('{ArrowUp}');
			await expect.element(quantity).toHaveValue('50.5');
			await userEvent.keyboard('{PageUp}');
			await expect.element(quantity).toHaveValue('55.5');
			await userEvent.keyboard('{PageDown}{PageDown}');
			await expect.element(quantity).toHaveValue('45.5');
		});

		it.each([NaN, 0, -5])(
			'moves Page Up and Page Down by ten steps given a page step of %d',
			async (pageStep) => {
				const { quantity, onchange } = await setup({ value: 50, pageStep });
				await focusByTab(quantity);

				await userEvent.keyboard('{PageUp}');
				await expect.element(quantity).toHaveValue('60');
				await userEvent.keyboard('{PageDown}{PageDown}');
				await expect.element(quantity).toHaveValue('40');
				expect(onchange.mock.calls).toEqual([[60], [50], [40]]);
			}
		);

		it('moves Page Up and Page Down by its page step', async () => {
			const { quantity } = await setup({ value: 50, pageStep: 25 });
			await focusByTab(quantity);

			await userEvent.keyboard('{PageUp}');
			await expect.element(quantity).toHaveValue('75');
			await userEvent.keyboard('{PageDown}{PageDown}');
			await expect.element(quantity).toHaveValue('25');
		});

		it('moves a value off the steps to the next step', async () => {
			const { quantity } = await setup({ value: 12, min: 0, step: 5 });
			await focusByTab(quantity);

			await userEvent.keyboard('{ArrowUp}');

			await expect.element(quantity).toHaveValue('15');
		});

		it('steps from the number being typed', async () => {
			const { quantity, onchange } = await setup();
			await focusByTab(quantity);

			await userEvent.keyboard('7.{ArrowUp}');

			await expect.element(quantity).toHaveValue('8');
			expect(onchange.mock.calls).toEqual([[7], [8]]);
		});

		it('rewrites typed text it steps from, so the text does not come back', async () => {
			const { quantity } = await setup({ value: 4 });
			await focusByTab(quantity);

			await userEvent.keyboard('{End}.0{ArrowUp}{ArrowDown}');

			await expect.element(quantity).toHaveValue('4');
		});

		it('starts an empty field at 0, or its min', async () => {
			const { quantity, rerender } = await setup();
			await focusByTab(quantity);

			await userEvent.keyboard('{ArrowUp}');
			await expect.element(quantity).toHaveValue('0');

			await rerender({ value: undefined, min: 3 });
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(quantity).toHaveValue('3');
		});

		it('moves to its bounds with Home and End', async () => {
			const { quantity, onchange } = await setup({ value: 4, min: 1, max: 9 });
			await focusByTab(quantity);

			await userEvent.keyboard('{End}');
			await expect.element(quantity).toHaveValue('9');
			await userEvent.keyboard('{Home}');
			await expect.element(quantity).toHaveValue('1');
			expect(onchange.mock.calls).toEqual([[9], [1]]);
		});

		it('leaves Home and End to the caret without the bound they would move to', async () => {
			const { quantity, onchange } = await setup({ value: 1234 });
			await focusByTab(quantity);

			// End first: tabbing in selects the text, which already puts the selection's start at 0.
			await userEvent.keyboard('{End}');
			expect(inputOf(quantity).selectionStart).toBe(4);
			await userEvent.keyboard('{Home}');
			expect(inputOf(quantity).selectionStart).toBe(0);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Left and Right to the caret', async () => {
			const { quantity, onchange } = await setup({ value: 1234 });
			await focusByTab(quantity);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
			expect(inputOf(quantity).selectionStart).toBe(2);
			await userEvent.keyboard('{ArrowRight}');
			expect(inputOf(quantity).selectionStart).toBe(3);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stops at its bounds without reporting a change', async () => {
			const { quantity, onchange } = await setup({ value: 8, min: 1, max: 9 });
			await focusByTab(quantity);

			await userEvent.keyboard('{ArrowUp}{ArrowUp}{PageUp}');

			await expect.element(quantity).toHaveValue('9');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(9);
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const scrolled = scrolledPage();
			const { quantity } = await setup({ value: 50, min: 0, max: 100 });
			await focusByTab(quantity);
			// Focus scrolls the field into view, and the browser scrolls for a key a frame or more later.
			await frames();
			const before = scrolled();

			await userEvent.keyboard('{PageDown}{ArrowDown}{End}{PageUp}{Home}');
			await frames();

			expect(scrolled()).toEqual(before);
			await expect.element(quantity).toHaveValue('0');
		});

		it('ignores the arrows with a modifier held, leaving them to the browser', async () => {
			const { quantity, onchange } = await setup({ value: 4 });
			const allowed = keyDefaultAllowed();
			await focusByTab(quantity);

			for (const key of [
				'{Control>}{ArrowUp}{/Control}',
				'{Alt>}{ArrowDown}{/Alt}',
				'{Meta>}{ArrowUp}{/Meta}'
			]) {
				await userEvent.keyboard(key);
				// What a modified arrow does in a text input differs between engines.
				expect(allowed()).toBe(true);
			}

			await expect.element(quantity).toHaveValue('4');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Shift with Home and End to select text, even with bounds', async () => {
			const { quantity, onchange } = await setup({ value: 45, min: 1, max: 99 });
			await focusByTab(quantity);
			// Right collapses the selection tabbing in made to the end, where plain End would move the value.
			await userEvent.keyboard('{ArrowRight}');

			await userEvent.keyboard('{Shift>}{Home}{/Shift}');
			expect([inputOf(quantity).selectionStart, inputOf(quantity).selectionEnd]).toEqual([0, 2]);
			await userEvent.keyboard('{ArrowLeft}{Shift>}{End}{/Shift}');
			expect([inputOf(quantity).selectionStart, inputOf(quantity).selectionEnd]).toEqual([0, 2]);

			await expect.element(quantity).toHaveValue('45');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Tab to the browser', async () => {
			const { quantity } = await setup();
			addToBody('<button type="button">After</button>');
			await focusByTab(quantity);

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});
	});

	describe('buttons', () => {
		it('renders none without labels', async () => {
			await setup();

			await expect.element(page.getByRole('button')).not.toBeInTheDocument();
		});

		it('renders only the buttons it has labels for', async () => {
			await setup({ incrementLabel: 'More' });

			expect(page.getByRole('button').all()).toHaveLength(1);
			await expect.element(page.getByRole('button', { name: 'More' })).toBeVisible();
		});

		it('are buttons named by their labels, controlling the input', async () => {
			const { quantity, decrement, increment } = await setup(buttonLabels);

			for (const button of [decrement, increment]) {
				await expect.element(button).toHaveAttribute('type', 'button');
				await expect
					.element(button)
					.toHaveAttribute('aria-controls', quantity.element().getAttribute('id'));
			}
		});

		it('step the value, reporting each change', async () => {
			const { quantity, onchange, decrement, increment } = await setup({
				...buttonLabels,
				value: 4,
				step: 2
			});

			await userEvent.click(increment);
			await expect.element(quantity).toHaveValue('6');
			await userEvent.click(decrement);
			await userEvent.click(decrement);
			await expect.element(quantity).toHaveValue('2');
			expect(onchange.mock.calls).toEqual([[6], [4], [2]]);
		});

		it('start an empty field at 0', async () => {
			const { quantity, increment } = await setup(buttonLabels);

			await userEvent.click(increment);

			await expect.element(quantity).toHaveValue('0');
		});

		it('are out of the tab order', async () => {
			const { quantity } = await setup(buttonLabels);
			addToBody('<button type="button">After</button>');
			await focusByTab(quantity);

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});

		it('keep focus on the input when pressed', async () => {
			const { quantity, increment } = await setup({ ...buttonLabels, value: 4 });
			await focusByTab(quantity);

			await userEvent.click(increment);

			await expect.element(quantity).toHaveFocus();
			await expect.element(quantity).toHaveValue('5');
		});

		it('leave focus where it was when pressed from outside the field', async () => {
			await render(NumberField, {
				target: betweenButtons(),
				props: { label: 'Quantity', ...buttonLabels, value: 4 }
			});
			const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
			const { increment } = parts(quantity);
			const before = page.getByRole('button', { name: 'Before' });
			await focusByTab(before);

			await userEvent.click(increment);

			await expect.element(before).toHaveFocus();
			await expect.element(quantity).toHaveValue('5');
		});

		it('step from a typed number, rewriting the text', async () => {
			const { quantity, increment } = await setup(buttonLabels);
			await focusByTab(quantity);
			await userEvent.keyboard('7.');

			await userEvent.click(increment);

			await expect.element(quantity).toHaveValue('8');
		});

		it('rewrite typed text they step from, so the text does not come back', async () => {
			const { quantity, decrement, increment } = await setup({ ...buttonLabels, value: 4 });
			await focusByTab(quantity);
			await userEvent.keyboard('{End}.0');

			await userEvent.click(increment);
			await userEvent.click(decrement);

			await expect.element(quantity).toHaveValue('4');
		});

		it('are disabled at the bound they would move past', async () => {
			const { decrement, increment, rerender } = await setup({
				...buttonLabels,
				value: 1,
				min: 1,
				max: 9
			});
			await expect.element(decrement).toBeDisabled();
			await expect.element(increment).toBeEnabled();

			await rerender({ value: 9 });

			await expect.element(decrement).toBeEnabled();
			await expect.element(increment).toBeDisabled();

			await rerender({ value: 50 });
			await expect.element(increment).toBeDisabled();

			await rerender({ value: 9, min: 0, max: 10, step: 3 });
			await expect.element(increment).toBeDisabled();
		});

		it('fade their icon and show a not-allowed cursor while disabled', async () => {
			const { decrement } = await setup({ ...buttonLabels, value: 1, min: 1 });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(decrement.element().querySelector('svg')!).opacity).toBe('0.3');
			expect(getComputedStyle(decrement.element()).cursor).toBe('not-allowed');
		});

		it('sit at the end of the input, decrease first', async () => {
			const { quantity, control, decrement, increment } = await setup(buttonLabels);

			expect(rect(decrement.element()).left).toBeGreaterThanOrEqual(
				rect(quantity.element()).right - 0.5
			);
			expect(rect(increment.element()).left).toBeGreaterThanOrEqual(
				rect(decrement.element()).right - 0.5
			);
			expect(rect(increment.element()).right).toBeCloseTo(
				rect(control()).right - control().clientLeft,
				0
			);
		});

		it('sit at the start of the input in right-to-left text, mirrored', async () => {
			rightToLeftPage();
			const { quantity, control, decrement, increment } = await setup(buttonLabels);

			expect(rect(decrement.element()).right).toBeLessThanOrEqual(
				rect(quantity.element()).left + 0.5
			);
			expect(rect(increment.element()).right).toBeLessThanOrEqual(
				rect(decrement.element()).left + 0.5
			);
			expect(rect(increment.element()).left).toBeCloseTo(
				rect(control()).left + control().clientLeft,
				0
			);
		});

		it('are divided from the input by a border, and highlight in the accent color on hover', async () => {
			const { increment } = await setup(buttonLabels);
			overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
			overrideToken('--ui-border-width', '3px');
			overrideAccent();
			const style = getComputedStyle(increment.element());
			expect(style.borderInlineStartStyle).toBe('solid');
			expect(style.borderInlineStartWidth).toBe('3px');
			expect(style.borderInlineStartColor).toBe('oklch(0.6 0.1 30)');

			await expectAccentHoverTint(increment);
		});
	});

	it('writes the new value back through bind:value', async () => {
		let value: number | undefined = 4;
		await render(NumberField, {
			label: 'Quantity',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});
		await focusByTab(page.getByRole('spinbutton'));

		await userEvent.keyboard('{ArrowUp}');

		expect(value).toBe(5);
	});

	it('follows a new value from the parent without reporting it', async () => {
		const { quantity, rerender, onchange } = await setup({ value: 4 });

		await rerender({ value: 7 });

		await expect.element(quantity).toHaveValue('7');
		await expect.element(quantity).toHaveAttribute('aria-valuenow', '7');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('shows a new value from the parent in place of text being typed', async () => {
		const { quantity, rerender } = await setup();
		await focusByTab(quantity);
		await userEvent.keyboard('7.');

		await rerender({ value: 3 });

		await expect.element(quantity).toHaveValue('3');
	});

	describe('read-only', () => {
		it('takes focus but no typing, stepping or button presses', async () => {
			const { quantity, onchange, increment } = await setup({
				...buttonLabels,
				value: 4,
				readonly: true
			});
			await focusByTab(quantity);

			await userEvent.keyboard('{End}5{ArrowUp}{PageUp}');

			await expect.element(quantity).toHaveAttribute('readonly');
			await expect.element(quantity).toHaveValue('4');
			await expect.element(increment).toBeDisabled();
			expect(onchange).not.toHaveBeenCalled();
		});

		it('keeps a value outside its range on Enter and when left, submitting it as it is', async () => {
			const { form, onsubmit } = formOnPage();
			const onchange = vi.fn();
			await render(NumberField, {
				target: form,
				props: { label: 'Quantity', name: 'quantity', value: 50, max: 9, readonly: true, onchange }
			});
			const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
			await focusByTab(quantity);

			await userEvent.keyboard('{Enter}');
			await userEvent.tab();

			await expect.element(quantity).toHaveValue('50');
			expect(onchange).not.toHaveBeenCalled();
			expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
			expect(formEntries(form)).toEqual([['quantity', '50']]);
		});
	});

	describe('disabled', () => {
		it('is out of the tab order, with its buttons, and tells assistive technology', async () => {
			const { quantity, decrement, increment } = await setup({
				...buttonLabels,
				value: 4,
				disabled: true
			});
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(quantity).toBeDisabled();
			await expect.element(decrement).toBeDisabled();
			await expect.element(increment).toBeDisabled();
		});

		it('fades out, with a not-allowed cursor', async () => {
			const { quantity, control } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(control()).opacity).toBe('0.3');
			expect(getComputedStyle(quantity.element()).cursor).toBe('not-allowed');
		});
	});

	it('puts the label above the field, both at the start', async () => {
		const { control, root } = await setup();
		const label = textRect(page.getByText('Quantity').element());

		expect(label.left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(control()).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(control()).top).toBeGreaterThanOrEqual(label.bottom);
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { quantity, root } = await setup({ value: 4 });
		const label = textRect(page.getByText('Quantity').element());

		expect(label.right).toBeCloseTo(rect(root()).right, 0);
		expect(label.left).toBeGreaterThan(rect(root()).left);
		expect(getComputedStyle(quantity.element()).direction).toBe('rtl');
	});

	it('draws the field bordered in the border color on the background', async () => {
		const { control, quantity } = await setup(buttonLabels);
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');
		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-border-width', '3px');

		const style = getComputedStyle(control());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopWidth).toBe('3px');
		expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		expect(style.backgroundColor).toBe('oklch(0.98 0.01 90)');
		expect(style.borderTopLeftRadius).toBe('9px');
		expect(style.borderBottomRightRadius).toBe('9px');
		expect(getComputedStyle(quantity.element()).borderTopStyle).toBe('none');
	});

	it('rounds the last button into the field’s corners', async () => {
		const { increment } = await setup(buttonLabels);
		overrideToken('--ui-radius-md', '9px');

		expect(getComputedStyle(increment.element()).borderTopRightRadius).toBe('9px');
		expect(getComputedStyle(increment.element()).borderBottomRightRadius).toBe('9px');
	});

	it('rings the whole field in the accent color while the input has focus', async () => {
		const { quantity, control } = await setup(buttonLabels);
		overrideAccent();
		overrideToken('--ui-focus-ring-width', '4px');
		overrideToken('--ui-border-width', '3px');
		expect(getComputedStyle(control()).outlineStyle).toBe('none');

		await focusByTab(quantity);

		expectAccentFocusRing(control());
		const style = getComputedStyle(control());
		expect(style.outlineWidth).toBe('4px');
		expect(style.outlineOffset).toBe('3px');
		expect(getComputedStyle(quantity.element()).outlineStyle).toBe('none');
	});

	it('lines its digits up in columns', async () => {
		const { quantity } = await setup();

		expect(getComputedStyle(quantity.element()).fontVariantNumeric).toBe('tabular-nums');
	});

	it('takes the surrounding font, in the label and the input', async () => {
		const wrapper = fontWrapper();
		await render(NumberField, { target: wrapper, props: { label: 'Quantity' } });

		expect(fontOf(page.getByText('Quantity').element())).toEqual(fontOf(wrapper));
		expect(fontOf(page.getByRole('spinbutton').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { quantity, root, increment } = await setup(buttonLabels);
		overrideToken('--ui-space-1', '7px');
		overrideToken('--ui-space-2', '13px');
		overrideToken('--ui-space-3', '20px');
		overrideToken('--ui-icon-size', '22px');
		overrideToken('--ui-color-fg', 'oklch(40% 0.1 300)');

		const input = getComputedStyle(quantity.element());
		expect(input.paddingInlineStart).toBe('20px');
		expect(input.paddingInlineEnd).toBe('20px');
		expect(input.paddingBlockStart).toBe('13px');
		expect(input.paddingBlockEnd).toBe('13px');
		expect(getComputedStyle(increment.element()).paddingInlineStart).toBe('20px');
		expect(rect(increment.element().querySelector('svg')!).width).toBe(22);
		expect(getComputedStyle(root()).rowGap).toBe('7px');
		expect(getComputedStyle(page.getByText('Quantity').element()).color).toBe('oklch(0.4 0.1 300)');
		expect(input.color).toBe('oklch(0.4 0.1 300)');
		expect(getComputedStyle(increment.element()).color).toBe('oklch(0.4 0.1 300)');
	});

	it('is at least the field width', async () => {
		const { root } = await setup();
		overrideToken('--ui-field-min-inline-size', '30rem');

		expect(rect(root()).width).toBe(480);
	});
});

describe('NumberField attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { quantity, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('number-field', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(quantity).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { quantity } = await setup({
			...buttonLabels,
			placeholder: '1–9',
			'aria-label': 'Tickets',
			'data-testid': 'quantity'
		});
		const tickets = page.getByRole('spinbutton', { name: 'Tickets' });

		await expect.element(tickets).toHaveAttribute('placeholder', '1–9');
		await expect.element(tickets).toHaveAttribute('data-testid', 'quantity');
		expect(parts(tickets).root().querySelectorAll('[data-testid]')).toHaveLength(1);
		expect(quantity.elements()).toHaveLength(0);
	});

	it('lets a consumer inputmode win over its own', async () => {
		const { quantity } = await setup({ min: 0, step: 1, inputmode: 'decimal' });

		await expect.element(quantity).toHaveAttribute('inputmode', 'decimal');
	});

	it('asks phones for a keyboard with the keys its range needs', async () => {
		const { quantity, rerender } = await setup({ min: 0, step: 1 });
		await expect.element(quantity).toHaveAttribute('inputmode', 'numeric');

		await rerender({ step: 0.1 });
		await expect.element(quantity).toHaveAttribute('inputmode', 'decimal');

		await rerender({ min: -10 });
		await expect.element(quantity).toHaveAttribute('inputmode', 'text');
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(NumberField, {
			label: 'Quantity',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('spinbutton').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<NumberFieldProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'textbox' },
			// @ts-expect-error `type` is owned.
			{ type: 'number' },
			// @ts-expect-error `aria-valuenow` is owned.
			{ 'aria-valuenow': 99 },
			// @ts-expect-error `aria-valuemin` is owned.
			{ 'aria-valuemin': 99 },
			// @ts-expect-error `aria-valuemax` is owned.
			{ 'aria-valuemax': 99 },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		await setup({
			value: 4,
			min: 1,
			max: 9,
			...(Object.assign({}, ...owned) as Partial<NumberFieldProps>)
		});
		const quantity = page.getByRole('spinbutton', { name: 'Quantity' });

		await expect.element(quantity).toHaveAttribute('type', 'text');
		await expect.element(quantity).toHaveAttribute('aria-valuenow', '4');
		await expect.element(quantity).toHaveAttribute('aria-valuemin', '1');
		await expect.element(quantity).toHaveAttribute('aria-valuemax', '9');
		await expect.element(quantity).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the input, keeping the label and buttons linked', async () => {
		const { quantity, increment } = await setup({ ...buttonLabels, id: 'tickets' });

		await expect.element(quantity).toHaveAttribute('id', 'tickets');
		await expect.element(quantity).toHaveAccessibleName('Quantity');
		await expect.element(increment).toHaveAttribute('aria-controls', 'tickets');
		await userEvent.click(page.getByText('Quantity'));
		await expect.element(quantity).toHaveFocus();
	});

	it('calls a consumer oninput before reporting the change', async () => {
		const oninput = vi.fn();
		const { quantity, onchange } = await setup({ oninput });
		await focusByTab(quantity);

		await userEvent.keyboard('3');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onchange).toHaveBeenCalledExactlyOnceWith(3);
		expect(oninput.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
	});

	it('runs a consumer onkeydown alongside its own', async () => {
		const onkeydown = vi.fn();
		const { quantity } = await setup({ value: 4, onkeydown });
		await focusByTab(quantity);
		onkeydown.mockClear();

		await userEvent.keyboard('{ArrowUp}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		await expect.element(quantity).toHaveValue('5');
	});

	it('skips its own handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'ArrowUp') event.preventDefault();
		});
		const { quantity, onchange } = await setup({ value: 4, onkeydown });
		await focusByTab(quantity);

		await userEvent.keyboard('{ArrowUp}');

		await expect.element(quantity).toHaveValue('4');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('runs a consumer onblur alongside settling the value', async () => {
		const onblur = vi.fn();
		const { quantity, onchange } = await setup({ max: 9, onblur });
		await quantity.fill('50');
		onchange.mockClear();

		await userEvent.tab();

		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(onchange).toHaveBeenCalledExactlyOnceWith(9);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { quantity } = await setup({ onfocus });

		await focusByTab(quantity);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('NumberField in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof NumberField>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount, rerender } = await render(NumberField, {
			target: form,
			props: { label: 'Quantity', name: 'quantity', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const quantity = page.getByRole('spinbutton', { name: 'Quantity' });
		const entries = () => formEntries(form);
		return { form, quantity, onchange, onsubmit, entries, unmount, rerender };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Up to nine per order.', error: 'Enter a quantity.' },
			'Up to nine per order. Enter a quantity.',
			true
		],
		['description only', { description: 'Up to nine per order.' }, 'Up to nine per order.', false],
		['error only', { error: 'Enter a quantity.' }, 'Enter a quantity.', true]
	])('links the %s to the field', async (_, props, description, invalid) => {
		const { quantity } = await setupInForm(props);

		await expectFieldMessages(quantity, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="stock">Twelve left.</p>');
		const { quantity } = await setupInForm({
			description: 'Up to nine per order.',
			error: 'Enter a quantity.',
			'aria-describedby': 'stock'
		});

		await expect
			.element(quantity)
			.toHaveAccessibleDescription('Up to nine per order. Enter a quantity. Twelve left.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { quantity } = await setupInForm();

		await expect.element(quantity).not.toHaveAttribute('aria-describedby');
		await expect.element(quantity).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, input and error in that order', async () => {
		const { quantity } = await setupInForm({
			description: 'Up to nine per order.',
			error: 'Enter a quantity.'
		});

		expectInDocumentOrder(
			page.getByText('Quantity', { exact: true }),
			page.getByText('Up to nine per order.'),
			quantity,
			page.getByText('Enter a quantity.')
		);
	});

	it('draws the description muted and the error and the invalid border in the danger color', async () => {
		const { quantity } = await setupInForm({
			description: 'Up to nine per order.',
			error: 'Enter a quantity.'
		});
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(page.getByText('Up to nine per order.').element()).color).toBe(
			'oklch(0.55 0.05 250)'
		);
		expect(getComputedStyle(page.getByText('Enter a quantity.').element()).color).toBe(
			'oklch(0.5 0.2 30)'
		);
		expect(getComputedStyle(parts(quantity).control()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its value under its name, not from the input', async () => {
		const { quantity, entries } = await setupInForm({ value: 4 });

		expect(entries()).toEqual([['quantity', '4']]);
		await expect.element(quantity).not.toHaveAttribute('name');
	});

	it('submits an empty string while empty', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['quantity', '']]);
	});

	it('submits the typed number, and an empty string while the text is not a number', async () => {
		const { quantity, entries } = await setupInForm();

		await quantity.fill('12.5');
		expect(entries()).toEqual([['quantity', '12.5']]);

		await quantity.fill('12,5');
		expect(entries()).toEqual([['quantity', '']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 4, disabled: true });

		expect(entries()).toEqual([]);
	});

	it('submits the form on Enter once the text shows the value', async () => {
		const { quantity, onsubmit, entries } = await setupInForm({ value: 4 });
		await focusByTab(quantity);

		await userEvent.keyboard('{ArrowUp}{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		expect(entries()).toEqual([['quantity', '5']]);
	});

	it('settles the text on Enter instead of submitting, while the value would change', async () => {
		const { quantity, onsubmit, onchange, entries } = await setupInForm({ max: 9 });
		await focusByTab(quantity);
		await userEvent.keyboard('50');
		onchange.mockClear();

		await userEvent.keyboard('{Enter}');

		await expect.element(quantity).toHaveValue('9');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(9);
		expect(onsubmit).not.toHaveBeenCalled();
		expect(entries()).toEqual([['quantity', '9']]);

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('clears text that is not a number on Enter instead of submitting', async () => {
		const { quantity, onsubmit } = await setupInForm();
		await focusByTab(quantity);
		await userEvent.keyboard('abc');

		await userEvent.keyboard('{Enter}');

		await expect.element(quantity).toHaveValue('');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('blocks submission while required and empty, with the browser’s message on the input', async () => {
		const { form, quantity } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect(inputOf(quantity).validity.valueMissing).toBe(true);

		await quantity.fill('3');

		expect(form.checkValidity()).toBe(true);
	});

	it('links and marks an error that arrives after mount, and unlinks it once cleared', async () => {
		const { quantity, rerender } = await setupInForm();

		await rerender({ error: 'Enter a quantity.' });

		await expect.element(quantity).toHaveAccessibleDescription('Enter a quantity.');
		await expect.element(quantity).toHaveAttribute('aria-invalid', 'true');

		await rerender({ error: undefined });

		await expect.element(quantity).not.toHaveAttribute('aria-describedby');
		await expect.element(quantity).not.toHaveAttribute('aria-invalid');
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Enter a quantity.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { quantity, onchange, entries } = await setupInForm({ value: 4 });
		await quantity.fill('7.');
		onchange.mockClear();

		await clickReset();

		await expect.element(quantity).toHaveValue('4');
		await expect.poll(entries).toEqual([['quantity', '4']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(4);
	});

	it('rewrites typed text that spells the initial value on a reset from script', async () => {
		const { form, quantity, onchange } = await setupInForm({ value: 4 });
		await focusByTab(quantity);
		await userEvent.keyboard('{End}.0');

		// A script's reset leaves focus in the field, where pressing a reset button would leave it first.
		form.reset();
		await afterReset();

		await expect.element(quantity).toHaveValue('4');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('restores an initially empty field on reset', async () => {
		const { quantity, onchange, entries } = await setupInForm();
		await quantity.fill('7');
		onchange.mockClear();

		await clickReset();

		await expect.element(quantity).toHaveValue('');
		await expect.poll(entries).toEqual([['quantity', '']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it('clears text that is not a number on reset, with nothing to report', async () => {
		const { quantity, onchange } = await setupInForm();
		await quantity.fill('abc');
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(quantity).toHaveValue('');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('keeps a value set by the parent through a reset with nothing changed', async () => {
		const { quantity, onchange, entries } = await setupInForm({ value: 4 });

		await clickReset();
		await afterReset();

		await expect.element(quantity).toHaveValue('4');
		expect(entries()).toEqual([['quantity', '4']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, quantity, onchange, unmount } = await setupInForm();
		await quantity.fill('7');
		onchange.mockClear();
		const input = inputOf(quantity);
		await unmount();
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, quantity, onchange } = await setupInForm();
		await quantity.fill('7');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(quantity).toHaveValue('7');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ value: 4 });
		form.id = 'order';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(NumberField, {
			target: outside,
			props: { label: 'Guests', name: 'guests', form: 'order', onchange }
		});
		const guests = page.getByRole('spinbutton', { name: 'Guests' });
		await guests.fill('2');
		expect(entries()).toEqual([
			['quantity', '4'],
			['guests', '2']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(guests).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});
});

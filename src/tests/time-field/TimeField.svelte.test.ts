import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { TimeField, type TimeFieldProps } from '#lib';
import { expectAccentFocusRing, overrideAccent } from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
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
	formOnPage,
	inputOf
} from '../fixtures/form.js';
import { rect, textRect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { forceColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';
import { frames } from '../fixtures/wait.js';

async function setup(props: Partial<ComponentProps<typeof TimeField>> = {}) {
	const onchange = vi.fn();
	const result = await render(TimeField, { label: 'Start', onchange, ...props });
	const start = page.getByRole('spinbutton', { name: 'Start' });
	const root = () => start.element().closest('.time-field')!;
	return { ...result, start, root, onchange };
}

const minutes = (hours: number, minute = 0) => String(hours * 60 + minute);

describe('TimeField', () => {
	it('is an empty spinbutton named by its label, with no value or bounds', async () => {
		const { start } = await setup();

		await expect.element(start).toHaveAccessibleName('Start');
		await expect.element(start).toHaveValue('');
		await expect.element(start).toHaveAttribute('type', 'text');
		await expect.element(start).not.toHaveAttribute('aria-valuenow');
		await expect.element(start).not.toHaveAttribute('aria-valuetext');
		await expect.element(start).not.toHaveAttribute('aria-valuemin');
		await expect.element(start).not.toHaveAttribute('aria-valuemax');
	});

	it('shows its value as its locale writes it, announcing the time it names', async () => {
		const { start } = await setup({ value: '14:30', min: '09:00', max: '17:00' });

		await expect.element(start).toHaveValue('2:30 PM');
		await expect.element(start).toHaveAttribute('aria-valuenow', minutes(14, 30));
		await expect.element(start).toHaveAttribute('aria-valuetext', '2:30 PM');
		await expect.element(start).toHaveAttribute('aria-valuemin', minutes(9));
		await expect.element(start).toHaveAttribute('aria-valuemax', minutes(17));
	});

	it.each([
		['de', '14:30'],
		['ko', '오후 2:30'],
		['ar-EG', '٢:٣٠ م'],
		['en-US-u-hc-h23', '14:30']
	])('writes its value on the clock of %s', async (locale, text) => {
		const { start } = await setup({ value: '14:30', locale });

		await expect.element(start).toHaveValue(text);
		await expect.element(start).toHaveAttribute('aria-valuetext', text);
	});

	it('rewrites its value, and reads typed times, in a locale set by the parent', async () => {
		const { start, rerender, onchange } = await setup({ value: '14:30' });

		await rerender({ locale: 'de' });
		await expect.element(start).toHaveValue('14:30');

		await start.fill('9.15');
		await userEvent.tab();
		await expect.element(start).toHaveValue('09:15');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('09:15');
	});

	it('shows a value in another form as empty', async () => {
		const { start } = await setup({ value: '2:30 PM' });

		await expect.element(start).toHaveValue('');
		await expect.element(start).not.toHaveAttribute('aria-valuenow');
	});

	it('marks a value outside its bounds invalid, until a time within them is chosen', async () => {
		const { start, rerender } = await setup({ value: '20:00', min: '09:00', max: '17:00' });
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');
		await expect.element(start).toHaveValue('8:00 PM');
		await expect.element(start).toHaveAttribute('aria-invalid', 'true');
		expect(getComputedStyle(start.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');

		await rerender({ value: '08:00' });
		await expect.element(start).toHaveAttribute('aria-invalid', 'true');

		await rerender({ value: '12:00' });
		await expect.element(start).not.toHaveAttribute('aria-invalid');
	});

	it('does not mark a time past its last step invalid without a max', async () => {
		const { start } = await setup({ value: '23:50', step: 15 });

		await expect.element(start).not.toHaveAttribute('aria-invalid');
	});

	it('dashes the border of an invalid field in forced colors mode, where its color is lost', async () => {
		await forceColors();
		const { start, rerender } = await setup({ value: '20:00', max: '17:00' });
		expect(getComputedStyle(start.element()).borderTopStyle).toBe('dashed');

		await rerender({ value: '12:00' });

		expect(getComputedStyle(start.element()).borderTopStyle).toBe('solid');
	});

	it('is in the tab order', async () => {
		const { start } = await setup();

		await focusByTab(start);
	});

	it('focuses the input when its label is clicked', async () => {
		const { start } = await setup();

		await userEvent.click(page.getByText('Start'));

		await expect.element(start).toHaveFocus();
	});

	describe('typing', () => {
		it('keeps typed text as it is, without reporting it, until the field is left', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await start.fill('9:15 am');

			await expect.element(start).toHaveValue('9:15 am');
			await expect.element(start).toHaveAttribute('aria-valuenow', minutes(14, 30));
			expect(onchange).not.toHaveBeenCalled();
		});

		it('takes a typed time when the field is left, rewriting it as the locale writes it', async () => {
			const { start, onchange } = await setup();
			await start.fill('9:15 pm');

			await userEvent.tab();

			await expect.element(start).toHaveValue('9:15 PM');
			await expect.element(start).toHaveAttribute('aria-valuenow', minutes(21, 15));
			expect(onchange).toHaveBeenCalledExactlyOnceWith('21:15');
		});

		it('reads a time on a 24-hour clock, and run together, in any locale', async () => {
			const { start, onchange } = await setup();

			await start.fill('1430');
			await userEvent.tab();

			await expect.element(start).toHaveValue('2:30 PM');
			expect(onchange).toHaveBeenCalledExactlyOnceWith('14:30');
		});

		it('reads the locale’s own digits and day periods', async () => {
			const { start, onchange } = await setup({ locale: 'ar-EG' });

			await start.fill('٢:٣٠ م');
			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith('14:30');
		});

		it('reverts text that names no time, keeping the value', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await start.fill('soon');

			await userEvent.tab();

			await expect.element(start).toHaveValue('2:30 PM');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('clears the value once the text is cleared and the field left', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await start.fill('');

			await userEvent.tab();

			await expect.element(start).toHaveValue('');
			await expect.element(start).not.toHaveAttribute('aria-valuenow');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
		});

		it('does not report a typed time that names the value', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await start.fill('14:30');

			await userEvent.tab();

			await expect.element(start).toHaveValue('2:30 PM');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('moves a typed time into its bounds', async () => {
			const { start, onchange } = await setup({ min: '09:00', max: '17:00' });

			await start.fill('8 pm');
			await userEvent.tab();
			await expect.element(start).toHaveValue('5:00 PM');

			await start.fill('6 am');
			await userEvent.tab();
			await expect.element(start).toHaveValue('9:00 AM');
			expect(onchange.mock.calls).toEqual([['17:00'], ['09:00']]);
		});

		it('snaps a typed time to the nearest step given one', async () => {
			const { start, onchange } = await setup({ step: 15 });

			await start.fill('10:07');
			await userEvent.tab();
			await expect.element(start).toHaveValue('10:00 AM');

			await start.fill('10:08');
			await userEvent.tab();
			await expect.element(start).toHaveValue('10:15 AM');
			expect(onchange.mock.calls).toEqual([['10:00'], ['10:15']]);
		});

		it('keeps a typed time off the steps without a step', async () => {
			const { start, onchange } = await setup();
			await start.fill('10:07');

			await userEvent.tab();

			expect(onchange).toHaveBeenCalledExactlyOnceWith('10:07');
		});

		it('leaves a value outside its bounds alone when the field is left untouched', async () => {
			const { start, onchange } = await setup({ value: '20:00', max: '17:00' });
			await focusByTab(start);

			await userEvent.tab();

			await expect.element(start).toHaveValue('8:00 PM');
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('keyboard', () => {
		it('steps by a minute with the arrows, reporting each change', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await focusByTab(start);

			await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');

			await expect.element(start).toHaveValue('2:31 PM');
			await expect.element(start).toHaveAttribute('aria-valuenow', minutes(14, 31));
			await expect.element(start).toHaveAttribute('aria-valuetext', '2:31 PM');
			expect(onchange.mock.calls).toEqual([['14:31'], ['14:32'], ['14:31']]);
		});

		it('steps by its step, and an hour with Page Up and Page Down', async () => {
			const { start } = await setup({ value: '14:30', step: 15 });
			await focusByTab(start);

			await userEvent.keyboard('{ArrowUp}');
			await expect.element(start).toHaveValue('2:45 PM');
			await userEvent.keyboard('{PageUp}');
			await expect.element(start).toHaveValue('3:45 PM');
			await userEvent.keyboard('{PageDown}{PageDown}');
			await expect.element(start).toHaveValue('1:45 PM');
		});

		it('steps across noon and its day period', async () => {
			const { start } = await setup({ value: '11:59' });
			await focusByTab(start);

			await userEvent.keyboard('{ArrowUp}');

			await expect.element(start).toHaveValue('12:00 PM');
		});

		it('steps from the time being typed', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await focusByTab(start);
			await userEvent.keyboard('{Control>}a{/Control}9:00 am');

			await userEvent.keyboard('{ArrowUp}');

			await expect.element(start).toHaveValue('9:01 AM');
			expect(onchange.mock.calls).toEqual([['09:00'], ['09:01']]);
		});

		it('steps from the value when the text being typed names no time', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await focusByTab(start);
			await userEvent.keyboard('{Control>}a{/Control}soon');

			await userEvent.keyboard('{ArrowUp}');

			await expect.element(start).toHaveValue('2:31 PM');
			expect(onchange).toHaveBeenCalledExactlyOnceWith('14:31');
		});

		it('starts an empty field at midnight, or its min', async () => {
			const { start, rerender } = await setup();
			await focusByTab(start);

			await userEvent.keyboard('{ArrowUp}');
			await expect.element(start).toHaveValue('12:00 AM');

			await rerender({ value: undefined, min: '09:00' });
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(start).toHaveValue('9:00 AM');
		});

		it('moves to its bounds with Home and End', async () => {
			const { start, onchange } = await setup({ value: '12:00', min: '09:00', max: '17:00' });
			await focusByTab(start);

			await userEvent.keyboard('{End}');
			await expect.element(start).toHaveValue('5:00 PM');
			await userEvent.keyboard('{Home}');
			await expect.element(start).toHaveValue('9:00 AM');
			expect(onchange.mock.calls).toEqual([['17:00'], ['09:00']]);
		});

		it('leaves Home and End to the caret without the bound they would move to', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await focusByTab(start);

			// End first: tabbing in selects the text, which already puts the selection's start at 0.
			await userEvent.keyboard('{End}');
			expect(inputOf(start).selectionStart).toBe(7);
			await userEvent.keyboard('{Home}');
			expect(inputOf(start).selectionStart).toBe(0);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Left and Right to the caret', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await focusByTab(start);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
			expect(inputOf(start).selectionStart).toBe(5);
			await userEvent.keyboard('{ArrowRight}');
			expect(inputOf(start).selectionStart).toBe(6);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('stops at its bounds without reporting a change', async () => {
			const { start, onchange } = await setup({ value: '16:59', max: '17:00' });
			await focusByTab(start);

			await userEvent.keyboard('{ArrowUp}{ArrowUp}{PageUp}');

			await expect.element(start).toHaveValue('5:00 PM');
			expect(onchange).toHaveBeenCalledExactlyOnceWith('17:00');
		});

		it('wraps around midnight without bounds', async () => {
			const { start, onchange } = await setup({ value: '23:59' });
			await focusByTab(start);

			await userEvent.keyboard('{ArrowUp}');
			await expect.element(start).toHaveValue('12:00 AM');
			await userEvent.keyboard('{ArrowDown}{ArrowDown}');
			await expect.element(start).toHaveValue('11:58 PM');
			expect(onchange.mock.calls).toEqual([['00:00'], ['23:59'], ['23:58']]);
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			const scrolled = scrolledPage();
			const { start } = await setup({ value: '12:00', min: '09:00', max: '17:00' });
			await focusByTab(start);
			// Focus scrolls the field into view, and the browser scrolls for a key a frame or more later.
			await frames();
			const before = scrolled();

			await userEvent.keyboard('{PageDown}{ArrowDown}{End}{PageUp}{Home}');
			await frames();

			expect(scrolled()).toEqual(before);
			await expect.element(start).toHaveValue('9:00 AM');
		});

		it('ignores the arrows with a modifier held, leaving them to the browser', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			const allowed = keyDefaultAllowed();
			await focusByTab(start);

			for (const key of [
				'{Control>}{ArrowUp}{/Control}',
				'{Alt>}{ArrowDown}{/Alt}',
				'{Meta>}{ArrowUp}{/Meta}',
				'{Shift>}{ArrowUp}{/Shift}'
			]) {
				await userEvent.keyboard(key);
				// What a modified arrow does in a text input differs between engines.
				expect(allowed()).toBe(true);
			}

			await expect.element(start).toHaveValue('2:30 PM');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves typing alone, applying nothing until the field is left', async () => {
			const { start, onchange } = await setup({ value: '14:30' });
			await focusByTab(start);

			await userEvent.keyboard('{Control>}a{/Control}9');

			await expect.element(start).toHaveValue('9');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Tab to the browser', async () => {
			const { start } = await setup();
			addToBody('<button type="button">After</button>');
			await focusByTab(start);

			await userEvent.tab();

			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		});
	});

	it('writes the new value back through bind:value', async () => {
		let value: string | undefined = '14:30';
		await render(TimeField, {
			label: 'Start',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});
		await focusByTab(page.getByRole('spinbutton'));

		await userEvent.keyboard('{ArrowUp}');

		expect(value).toBe('14:31');
	});

	it('follows a new value from the parent without reporting it', async () => {
		const { start, rerender, onchange } = await setup({ value: '14:30' });

		await rerender({ value: '07:05' });

		await expect.element(start).toHaveValue('7:05 AM');
		await expect.element(start).toHaveAttribute('aria-valuenow', minutes(7, 5));
		expect(onchange).not.toHaveBeenCalled();
	});

	it('shows a new value from the parent in place of text being typed', async () => {
		const { start, rerender } = await setup();
		await start.fill('9:1');

		await rerender({ value: '07:05' });

		await expect.element(start).toHaveValue('7:05 AM');
	});

	describe('read-only', () => {
		it('takes focus but no typing or stepping', async () => {
			const { start, onchange } = await setup({ value: '14:30', readonly: true });
			await focusByTab(start);

			await userEvent.keyboard('{End}5{ArrowUp}{PageUp}');
			await userEvent.tab();

			await expect.element(start).toHaveAttribute('readonly');
			await expect.element(start).toHaveValue('2:30 PM');
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { start } = await setup({ value: '14:30', disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(start).toBeDisabled();
		});

		it('ignores keys once disabled while focused', async () => {
			const { start, rerender, onchange } = await setup({ value: '14:30' });
			await focusByTab(start);

			await rerender({ disabled: true });
			// Firefox keeps focus on a field disabled under it while Chromium blurs it, so the key goes to the input itself.
			start
				.element()
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));

			await expect.element(start).toHaveValue('2:30 PM');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('fades out, with a not-allowed cursor', async () => {
			const { start } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(start.element()).opacity).toBe('0.3');
			expect(getComputedStyle(start.element()).cursor).toBe('not-allowed');
		});
	});

	it('puts the label above the field, both at the start', async () => {
		const { start, root } = await setup();
		const label = textRect(page.getByText('Start').element());

		expect(label.left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(start.element()).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(start.element()).top).toBeGreaterThanOrEqual(label.bottom);
	});

	it('mirrors its layout in right-to-left text', async () => {
		rightToLeftPage();
		const { start, root } = await setup({ value: '14:30', locale: 'ar-EG' });
		const label = textRect(page.getByText('Start').element());

		expect(label.right).toBeCloseTo(rect(root()).right, 0);
		expect(label.left).toBeGreaterThan(rect(root()).left);
		expect(getComputedStyle(start.element()).direction).toBe('rtl');
	});

	it('draws the field bordered in the border color on the background', async () => {
		const { start } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');
		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-border-width', '3px');

		const style = getComputedStyle(start.element());
		expect(style.borderTopStyle).toBe('solid');
		expect(style.borderTopWidth).toBe('3px');
		expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
		expect(style.backgroundColor).toBe('oklch(0.98 0.01 90)');
		expect(style.borderTopLeftRadius).toBe('9px');
	});

	it('rings the field in the accent color while it has focus', async () => {
		const { start } = await setup();
		overrideAccent();
		overrideToken('--ui-focus-ring-width', '4px');
		overrideToken('--ui-border-width', '3px');
		expect(getComputedStyle(start.element()).outlineStyle).toBe('none');

		await focusByTab(start);

		expectAccentFocusRing(start.element());
		const style = getComputedStyle(start.element());
		expect(style.outlineWidth).toBe('4px');
		expect(style.outlineOffset).toBe('3px');
	});

	it('lines its digits up in columns', async () => {
		const { start } = await setup();

		expect(getComputedStyle(start.element()).fontVariantNumeric).toBe('tabular-nums');
	});

	it('takes the surrounding font, in the label and the input', async () => {
		const wrapper = fontWrapper();
		await render(TimeField, { target: wrapper, props: { label: 'Start' } });

		expect(fontOf(page.getByText('Start').element())).toEqual(fontOf(wrapper));
		expect(fontOf(page.getByRole('spinbutton').element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { start, root } = await setup();
		overrideToken('--ui-space-1', '7px');
		overrideToken('--ui-space-2', '13px');
		overrideToken('--ui-space-3', '20px');
		overrideToken('--ui-color-fg', 'oklch(40% 0.1 300)');

		const input = getComputedStyle(start.element());
		expect(input.paddingInlineStart).toBe('20px');
		expect(input.paddingInlineEnd).toBe('20px');
		expect(input.paddingBlockStart).toBe('13px');
		expect(input.paddingBlockEnd).toBe('13px');
		expect(getComputedStyle(root()).rowGap).toBe('7px');
		expect(getComputedStyle(page.getByText('Start').element()).color).toBe('oklch(0.4 0.1 300)');
		expect(input.color).toBe('oklch(0.4 0.1 300)');
	});

	it('is at least the field width', async () => {
		const { root, start } = await setup();
		overrideToken('--ui-field-min-inline-size', '30rem');

		expect(rect(root()).width).toBe(480);
		expect(rect(start.element()).width).toBe(480);
	});
});

describe('TimeField attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { start, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('time-field', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(start).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { start } = await setup({
			placeholder: '9:00 AM',
			inputmode: 'numeric',
			'aria-label': 'Opening time',
			'data-testid': 'start'
		});
		const opening = page.getByRole('spinbutton', { name: 'Opening time' });

		await expect.element(opening).toHaveAttribute('placeholder', '9:00 AM');
		await expect.element(opening).toHaveAttribute('inputmode', 'numeric');
		await expect.element(opening).toHaveAttribute('data-testid', 'start');
		expect(
			opening.element().closest('.time-field')!.querySelectorAll('[data-testid]')
		).toHaveLength(1);
		expect(start.elements()).toHaveLength(0);
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(TimeField, {
			label: 'Start',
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
		const owned: Partial<TimeFieldProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'textbox' },
			// @ts-expect-error `type` is owned.
			{ type: 'time' },
			// @ts-expect-error `aria-valuenow` is owned.
			{ 'aria-valuenow': 99 },
			// @ts-expect-error `aria-valuetext` is owned.
			{ 'aria-valuetext': 'noon' },
			// @ts-expect-error `aria-valuemin` is owned.
			{ 'aria-valuemin': 99 },
			// @ts-expect-error `aria-valuemax` is owned.
			{ 'aria-valuemax': 99 },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		await setup({
			value: '14:30',
			min: '09:00',
			max: '17:00',
			...(Object.assign({}, ...owned) as Partial<TimeFieldProps>)
		});
		const start = page.getByRole('spinbutton', { name: 'Start' });

		await expect.element(start).toHaveAttribute('type', 'text');
		await expect.element(start).toHaveAttribute('aria-valuenow', minutes(14, 30));
		await expect.element(start).toHaveAttribute('aria-valuetext', '2:30 PM');
		await expect.element(start).toHaveAttribute('aria-valuemin', minutes(9));
		await expect.element(start).toHaveAttribute('aria-valuemax', minutes(17));
		await expect.element(start).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { start } = await setup({ id: 'opening' });

		await expect.element(start).toHaveAttribute('id', 'opening');
		await expect.element(start).toHaveAccessibleName('Start');
		await userEvent.click(page.getByText('Start'));
		await expect.element(start).toHaveFocus();
	});

	it('runs a consumer oninput alongside following the text', async () => {
		const oninput = vi.fn();
		const { start } = await setup({ oninput });
		await focusByTab(start);

		await userEvent.keyboard('9');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		await expect.element(start).toHaveValue('9');
	});

	it('runs a consumer onkeydown alongside its own', async () => {
		const onkeydown = vi.fn();
		const { start } = await setup({ value: '14:30', onkeydown });
		await focusByTab(start);
		onkeydown.mockClear();

		await userEvent.keyboard('{ArrowUp}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		await expect.element(start).toHaveValue('2:31 PM');
	});

	it('skips its own handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'ArrowUp') event.preventDefault();
		});
		const { start, onchange } = await setup({ value: '14:30', onkeydown });
		await focusByTab(start);

		await userEvent.keyboard('{ArrowUp}');

		await expect.element(start).toHaveValue('2:30 PM');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('runs a consumer onblur alongside taking the typed time', async () => {
		const onblur = vi.fn();
		const { start, onchange } = await setup({ onblur });
		await start.fill('9:00');

		await userEvent.tab();

		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(onchange).toHaveBeenCalledExactlyOnceWith('09:00');
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { start } = await setup({ onfocus });

		await focusByTab(start);

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('TimeField in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof TimeField>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount, rerender } = await render(TimeField, {
			target: form,
			props: { label: 'Start', name: 'start', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const start = page.getByRole('spinbutton', { name: 'Start' });
		const entries = () => formEntries(form);
		return { form, start, onchange, onsubmit, entries, unmount, rerender };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Doors open at nine.', error: 'Choose a time.' },
			'Doors open at nine. Choose a time.',
			true
		],
		['description only', { description: 'Doors open at nine.' }, 'Doors open at nine.', false],
		['error only', { error: 'Choose a time.' }, 'Choose a time.', true]
	])('links the %s to the field', async (_, props, description, invalid) => {
		const { start } = await setupInForm(props);

		await expectFieldMessages(start, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="hours">Open until five.</p>');
		const { start } = await setupInForm({
			description: 'Doors open at nine.',
			error: 'Choose a time.',
			'aria-describedby': 'hours'
		});

		await expect
			.element(start)
			.toHaveAccessibleDescription('Doors open at nine. Choose a time. Open until five.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { start } = await setupInForm();

		await expect.element(start).not.toHaveAttribute('aria-describedby');
		await expect.element(start).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, input and error in that order', async () => {
		const { start } = await setupInForm({
			description: 'Doors open at nine.',
			error: 'Choose a time.'
		});

		expectInDocumentOrder(
			page.getByText('Start', { exact: true }),
			page.getByText('Doors open at nine.'),
			start,
			page.getByText('Choose a time.')
		);
	});

	it('draws the description muted and the error and the invalid border in the danger color', async () => {
		const { start } = await setupInForm({
			description: 'Doors open at nine.',
			error: 'Choose a time.'
		});
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(page.getByText('Doors open at nine.').element()).color).toBe(
			'oklch(0.55 0.05 250)'
		);
		expect(getComputedStyle(page.getByText('Choose a time.').element()).color).toBe(
			'oklch(0.5 0.2 30)'
		);
		expect(getComputedStyle(start.element()).borderTopColor).toBe('oklch(0.5 0.2 30)');
	});

	it('submits its value as HH:MM under its name, not from the input', async () => {
		const { start, entries } = await setupInForm({ value: '14:30' });

		expect(entries()).toEqual([['start', '14:30']]);
		await expect.element(start).not.toHaveAttribute('name');
	});

	it('submits an empty string while empty, and for a value in another form', async () => {
		const { entries, rerender } = await setupInForm();
		expect(entries()).toEqual([['start', '']]);

		await rerender({ value: '2:30 PM' });

		expect(entries()).toEqual([['start', '']]);
	});

	it('submits the time typed once the field is left', async () => {
		const { start, entries } = await setupInForm({ value: '14:30' });

		await start.fill('9:05 pm');
		expect(entries()).toEqual([['start', '14:30']]);

		await userEvent.tab();
		expect(entries()).toEqual([['start', '21:05']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: '14:30', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('submits the form on Enter once the text shows the value', async () => {
		const { start, onsubmit, entries } = await setupInForm({ value: '14:30' });
		await focusByTab(start);

		await userEvent.keyboard('{ArrowUp}{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		expect(entries()).toEqual([['start', '14:31']]);
	});

	it('takes typed text on Enter instead of submitting, then submits on the next', async () => {
		const { start, onsubmit, onchange, entries } = await setupInForm({ max: '17:00' });
		await focusByTab(start);
		await userEvent.keyboard('8 pm');

		await userEvent.keyboard('{Enter}');

		await expect.element(start).toHaveValue('5:00 PM');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('17:00');
		expect(onsubmit).not.toHaveBeenCalled();
		expect(entries()).toEqual([['start', '17:00']]);

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('reverts text that names no time on Enter instead of submitting', async () => {
		const { start, onsubmit } = await setupInForm({ value: '14:30' });
		await focusByTab(start);
		await userEvent.keyboard('{Control>}a{/Control}soon');

		await userEvent.keyboard('{Enter}');

		await expect.element(start).toHaveValue('2:30 PM');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits a read-only field on Enter, keeping a value outside its bounds', async () => {
		const { start, onsubmit, onchange, entries } = await setupInForm({
			value: '20:00',
			max: '17:00',
			readonly: true
		});
		await focusByTab(start);

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
		expect(onchange).not.toHaveBeenCalled();
		expect(entries()).toEqual([['start', '20:00']]);
	});

	it('blocks submission while required and empty, with the browser’s message on the input', async () => {
		const { form, start } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect(inputOf(start).validity.valueMissing).toBe(true);

		await start.fill('9:00');
		await userEvent.tab();

		expect(form.checkValidity()).toBe(true);
	});

	it('links and marks an error that arrives after mount, and unlinks it once cleared', async () => {
		const { start, rerender } = await setupInForm();

		await rerender({ error: 'Choose a time.' });

		await expect.element(start).toHaveAccessibleDescription('Choose a time.');
		await expect.element(start).toHaveAttribute('aria-invalid', 'true');

		await rerender({ error: undefined });

		await expect.element(start).not.toHaveAttribute('aria-describedby');
		await expect.element(start).not.toHaveAttribute('aria-invalid');
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'Choose a time.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { start, onchange, entries } = await setupInForm({ value: '14:30' });
		await focusByTab(start);
		await userEvent.keyboard('{ArrowUp}');
		onchange.mockClear();

		await clickReset();

		await expect.element(start).toHaveValue('2:30 PM');
		await expect.poll(entries).toEqual([['start', '14:30']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('14:30');
	});

	it('rewrites typed text on a reset from script, with nothing to report', async () => {
		const { form, start, onchange } = await setupInForm({ value: '14:30' });
		await focusByTab(start);
		await userEvent.keyboard('{Control>}a{/Control}9:00');

		// A script's reset leaves focus in the field, where pressing a reset button would leave it first.
		form.reset();
		await afterReset();

		await expect.element(start).toHaveValue('2:30 PM');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('restores an initially empty field on reset', async () => {
		const { start, onchange, entries } = await setupInForm();
		await start.fill('9:00');
		await userEvent.tab();
		onchange.mockClear();

		await clickReset();

		await expect.element(start).toHaveValue('');
		await expect.poll(entries).toEqual([['start', '']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it('keeps a value set by the parent through a reset with nothing changed', async () => {
		const { start, onchange, entries } = await setupInForm({ value: '14:30' });

		await clickReset();
		await afterReset();

		await expect.element(start).toHaveValue('2:30 PM');
		expect(entries()).toEqual([['start', '14:30']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, start, onchange, unmount } = await setupInForm();
		await start.fill('9:00');
		await userEvent.tab();
		onchange.mockClear();
		const input = inputOf(start);
		await unmount();
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, start, onchange } = await setupInForm();
		await start.fill('9:00');
		await userEvent.tab();
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(start).toHaveValue('9:00 AM');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ value: '14:30' });
		form.id = 'booking';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(TimeField, {
			target: outside,
			props: { label: 'End', name: 'end', form: 'booking', onchange }
		});
		const end = page.getByRole('spinbutton', { name: 'End' });
		await end.fill('17:00');
		await userEvent.tab();
		expect(entries()).toEqual([
			['start', '14:30'],
			['end', '17:00']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(end).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});
});

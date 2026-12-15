import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { OtpField, type OtpFieldProps } from '#lib';
import { expectAccentFocusRing, overrideAccent } from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { focusByTab } from '../fixtures/focus.js';
import { textsOf } from '../fixtures/element-texts.js';
import { fontOf, fontWrapper } from '../fixtures/font.js';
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
import { centerOf } from '../fixtures/on-top.js';
import { expectMinimumTarget, rect, textRect } from '../fixtures/rect.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { overrideToken } from '../fixtures/tokens.js';

/** The boxes that draw the code, which assistive technology doesn't see, so no role reaches them. */
const slotsOf = (code: Locator) => [
	...code.element().closest('.otp-field')!.querySelectorAll<HTMLElement>('.slot')
];

/** The text each box shows. */
const shown = (code: Locator) => textsOf(slotsOf(code));

/** The indexes of the boxes drawn with a ring, marking where typing goes. */
const ringed = (code: Locator) =>
	slotsOf(code).flatMap((slot, index) =>
		getComputedStyle(slot).outlineStyle === 'none' ? [] : [index]
	);

/** The indexes of the boxes that show a caret. */
const withCaret = (code: Locator) =>
	slotsOf(code).flatMap((slot, index) => (slot.querySelector('.caret') ? [index] : []));

/** The centre of box `index`, as a position on the invisible input that covers it. */
function slotPosition(code: Locator, index: number) {
	const input = rect(code.element());
	const { x, y } = centerOf(slotsOf(code)[index]);
	return { x: x - input.left, y: y - input.top };
}

/** Presses on box `from` and releases on box `to`, dragging across the boxes between. */
const dragSlots = (code: Locator, from: number, to: number) =>
	commands.dragPointer([centerOf(slotsOf(code)[from]), centerOf(slotsOf(code)[to])]);

/** A finger's press on box `index`, dispatched as the browser sends it. */
function touchPress(code: Locator, index: number) {
	const { x, y } = centerOf(slotsOf(code)[index]);
	code.element().dispatchEvent(
		new PointerEvent('pointerdown', {
			bubbles: true,
			isPrimary: true,
			pointerType: 'touch',
			button: 0,
			clientX: x,
			clientY: y
		})
	);
}

/** Clicks the input at the centre of box `index`. */
const clickSlot = (code: Locator, index: number) =>
	userEvent.click(code, { position: slotPosition(code, index) });

async function setup(props: Partial<ComponentProps<typeof OtpField>> = {}) {
	const onchange = vi.fn();
	const oncomplete = vi.fn();
	const result = await render(OtpField, { label: 'Code', onchange, oncomplete, ...props });
	const code = page.getByRole('textbox', { name: 'Code' });
	const root = () => code.element().closest('.otp-field')!;
	return { ...result, code, onchange, oncomplete, root };
}

describe('OtpField', () => {
	it('is one empty text input named by its label, which the phone can fill with a code', async () => {
		const { code } = await setup();

		await expect.element(code).toHaveAccessibleName('Code');
		await expect.element(code).toHaveValue('');
		await expect.element(code).toHaveAttribute('type', 'text');
		await expect.element(code).toHaveAttribute('autocomplete', 'one-time-code');
		await expect.element(code).toHaveAttribute('inputmode', 'numeric');
		await expect.element(code).toHaveAttribute('spellcheck', 'false');
		await expect.element(code).not.toHaveAttribute('role');
		expect(page.getByRole('textbox').all()).toHaveLength(1);
		await expect.element(page.getByText('Code')).toBeVisible();
	});

	it('asks for a keyboard with letters when alphanumeric', async () => {
		const { code } = await setup({ characters: 'alphanumeric' });

		await expect.element(code).toHaveAttribute('inputmode', 'text');
	});

	it('draws one empty box per character, hidden from assistive technology', async () => {
		const { code, rerender } = await setup();

		expect(shown(code)).toEqual(['', '', '', '', '', '']);
		expect(slotsOf(code)[0].closest('[aria-hidden="true"]')).not.toBeNull();

		await rerender({ length: 4 });

		expect(shown(code)).toEqual(['', '', '', '']);
	});

	it('shows its value, a character a box', async () => {
		const { code } = await setup({ value: '4821' });

		await expect.element(code).toHaveValue('4821');
		expect(shown(code)).toEqual(['4', '8', '2', '1', '', '']);
	});

	it('is in the tab order', async () => {
		const { code } = await setup();

		await focusByTab(code);
	});

	it('focuses the input when its label is clicked', async () => {
		const { code } = await setup();

		await userEvent.click(page.getByText('Code'));

		await expect.element(code).toHaveFocus();
	});

	it('takes typed digits, a box each, reporting each change', async () => {
		const { code, onchange } = await setup();
		await focusByTab(code);

		await userEvent.keyboard('482');

		await expect.element(code).toHaveValue('482');
		expect(shown(code)).toEqual(['4', '8', '2', '', '', '']);
		expect(onchange.mock.calls).toEqual([['4'], ['48'], ['482']]);
	});

	it('refuses letters and symbols in a numeric code, reporting nothing', async () => {
		const { code, onchange } = await setup({ value: '48' });
		await focusByTab(code);

		await userEvent.keyboard('{End}a-');

		await expect.element(code).toHaveValue('48');
		expect(onchange).not.toHaveBeenCalled();
		await userEvent.keyboard('2');
		await expect.element(code).toHaveValue('482');
	});

	it('takes letters and digits when alphanumeric', async () => {
		const { code } = await setup({ characters: 'alphanumeric' });
		await focusByTab(code);

		await userEvent.keyboard('aB3-');

		await expect.element(code).toHaveValue('aB3');
		expect(shown(code)).toEqual(['a', 'B', '3', '', '', '']);
	});

	it('cleans up a pasted or autofilled code', async () => {
		const { code, onchange } = await setup();

		await code.fill('482-913');

		await expect.element(code).toHaveValue('482913');
		expect(shown(code)).toEqual(['4', '8', '2', '9', '1', '3']);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('482913');
	});

	it('takes digits from another script as ASCII ones', async () => {
		const { code } = await setup();

		await code.fill('٤٨٢٩١٣');

		await expect.element(code).toHaveValue('482913');
	});

	it('refuses typing past the last box', async () => {
		const { code, onchange } = await setup({ value: '48291' });
		await focusByTab(code);

		await userEvent.keyboard('{End}37');

		await expect.element(code).toHaveValue('482913');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('482913');
	});

	it('refuses typing into the middle of a full code, keeping the caret', async () => {
		const { code } = await setup({ value: '482913' });
		await focusByTab(code);

		await userEvent.keyboard('{Home}{ArrowRight}{ArrowRight}7');

		await expect.element(code).toHaveValue('482913');
		expect(inputOf(code).selectionStart).toBe(2);
	});

	it('deletes with Backspace, reporting it', async () => {
		const { code, onchange } = await setup({ value: '482' });
		await focusByTab(code);

		await userEvent.keyboard('{End}{Backspace}');

		await expect.element(code).toHaveValue('48');
		expect(shown(code)).toEqual(['4', '8', '', '', '', '']);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('48');
	});

	it('deletes the character after the caret with Delete, reporting it', async () => {
		const { code, onchange } = await setup({ value: '482' });
		await focusByTab(code);

		await userEvent.keyboard('{Home}{Delete}');

		await expect.element(code).toHaveValue('82');
		expect(shown(code)).toEqual(['8', '2', '', '', '', '']);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('82');
		expect(ringed(code)).toEqual([0]);
	});

	it('calls oncomplete once an edit fills the last box', async () => {
		const { code, oncomplete } = await setup();
		await focusByTab(code);

		await userEvent.keyboard('48291');
		expect(oncomplete).not.toHaveBeenCalled();

		await userEvent.keyboard('3');
		expect(oncomplete).toHaveBeenCalledExactlyOnceWith('482913');

		await userEvent.keyboard('7');
		expect(oncomplete).toHaveBeenCalledExactlyOnceWith('482913');
	});

	it('calls oncomplete again once a full code is edited and filled again', async () => {
		const { code, oncomplete } = await setup({ value: '482913' });
		await focusByTab(code);

		await userEvent.keyboard('{End}{Backspace}5');

		expect(oncomplete).toHaveBeenCalledExactlyOnceWith('482915');
	});

	it('calls oncomplete for a pasted code', async () => {
		const { code, oncomplete } = await setup({ length: 4 });

		await code.fill('1234');

		expect(oncomplete).toHaveBeenCalledExactlyOnceWith('1234');
	});

	it('writes the new value back through bind:value', async () => {
		let value: string | undefined = '';
		await render(OtpField, {
			label: 'Code',
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await page.getByRole('textbox').fill('482913');

		expect(value).toBe('482913');
	});

	it('follows a new value from the parent without reporting it', async () => {
		const { code, rerender, onchange, oncomplete } = await setup();

		await rerender({ value: '482913' });

		await expect.element(code).toHaveValue('482913');
		expect(shown(code)).toEqual(['4', '8', '2', '9', '1', '3']);
		expect(onchange).not.toHaveBeenCalled();
		expect(oncomplete).not.toHaveBeenCalled();
	});

	it('takes focus but no typing when read-only', async () => {
		const { code, onchange } = await setup({ value: '48', readonly: true });
		await focusByTab(code);

		await userEvent.keyboard('{End}2');

		await expect.element(code).toHaveValue('48');
		expect(onchange).not.toHaveBeenCalled();
	});

	describe('marking where typing goes', () => {
		it('rings no box until focused', async () => {
			const { code } = await setup({ value: '48' });

			expect(ringed(code)).toEqual([]);
			expect(withCaret(code)).toEqual([]);
		});

		it('rings the first box, with a caret in it, once an empty field is focused', async () => {
			const { code } = await setup();

			await focusByTab(code);

			expect(ringed(code)).toEqual([0]);
			expect(withCaret(code)).toEqual([0]);
		});

		it('moves the ring and caret to the next box as the user types', async () => {
			const { code } = await setup();
			await focusByTab(code);

			await userEvent.keyboard('48');

			expect(ringed(code)).toEqual([2]);
			expect(withCaret(code)).toEqual([2]);
		});

		it('rings the last box, with no caret, while the code is full', async () => {
			const { code } = await setup({ value: '48291' });
			await focusByTab(code);

			await userEvent.keyboard('{End}3');

			expect(ringed(code)).toEqual([5]);
			expect(withCaret(code)).toEqual([]);
		});

		it('follows the caret as the arrow keys move it', async () => {
			const { code } = await setup({ value: '482' });
			await focusByTab(code);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard('{ArrowLeft}');
			expect(ringed(code)).toEqual([2]);

			await userEvent.keyboard('{Home}');
			expect(ringed(code)).toEqual([0]);
		});

		it('rings every box a selection covers', async () => {
			const { code } = await setup({ value: '482913' });
			await focusByTab(code);
			await userEvent.keyboard('{End}');

			await userEvent.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}');

			expect(ringed(code)).toEqual([3, 4, 5]);
			expect(withCaret(code)).toEqual([]);
		});

		it('clears the ring once the field loses focus', async () => {
			const { code } = await setup();
			addToBody('<button type="button">After</button>');
			await focusByTab(code);

			await userEvent.tab();

			expect(ringed(code)).toEqual([]);
			expect(withCaret(code)).toEqual([]);
		});

		it('draws the ring in the accent color at the focus ring width', async () => {
			const { code } = await setup();
			overrideAccent();
			overrideToken('--ui-focus-ring-width', '4px');
			overrideToken('--ui-border-width', '3px');

			await focusByTab(code);

			expectAccentFocusRing(slotsOf(code)[0]);
			const style = getComputedStyle(slotsOf(code)[0]);
			expect(style.outlineWidth).toBe('4px');
			expect(style.outlineOffset).toBe('3px');
		});

		it('keeps the ring and caret in forced colors, as an outline and a border', async () => {
			await forceColors();
			const { code } = await setup();

			await focusByTab(code);

			const ring = getComputedStyle(slotsOf(code)[0]);
			expect(ring.outlineStyle).toBe('solid');
			expect(ring.outlineWidth).toBe('2px');
			const caret = getComputedStyle(slotsOf(code)[0].querySelector('.caret')!);
			expect(caret.borderInlineStartStyle).toBe('solid');
			expect(caret.borderInlineStartWidth).toBe('1px');
		});

		// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
		it.skipIf(server.browser === 'webkit')(
			'draws the ring and caret in the forced text color',
			async () => {
				await forceColors();
				const { code } = await setup();

				await focusByTab(code);

				const [text] = systemColors('CanvasText');
				expect(getComputedStyle(slotsOf(code)[0]).outlineColor).toBe(text);
				expect(
					getComputedStyle(slotsOf(code)[0].querySelector('.caret')!).borderInlineStartColor
				).toBe(text);
			}
		);
	});

	describe('clicking a box', () => {
		it('selects the character a box holds, so typing replaces it', async () => {
			const { code, onchange } = await setup({ value: '482913' });

			await clickSlot(code, 2);

			await expect.element(code).toHaveFocus();
			expect(ringed(code)).toEqual([2]);
			await userEvent.keyboard('7');
			await expect.element(code).toHaveValue('487913');
			expect(onchange).toHaveBeenCalledExactlyOnceWith('487913');
		});

		it('rings only the pressed box, never the box the browser’s own caret would land on', async () => {
			const { code } = await setup({ value: '482' });
			const rings: number[][] = [];
			// Records every ring the boxes show, however briefly, as each render lands.
			const observer = new MutationObserver(() => rings.push(ringed(code)));
			observer.observe(code.element().parentElement!, { attributes: true, subtree: true });

			await clickSlot(code, 1);
			observer.disconnect();

			expect(rings.filter((ring) => ring.length > 0)).toEqual([[1]]);
		});

		it('rings the pressed box while the button is still down, and the boxes a drag crosses as it goes', async () => {
			const { code } = await setup({ value: '482913' });
			const rings: number[][] = [];
			const observer = new MutationObserver(() => rings.push(ringed(code)));
			observer.observe(code.element().parentElement!, { attributes: true, subtree: true });

			await dragSlots(code, 1, 3);
			observer.disconnect();

			expect(rings.filter((ring) => ring.length > 0)).toEqual([[1], [1, 2], [1, 2, 3]]);
		});

		it('puts the caret after the code for an empty box past it', async () => {
			const { code } = await setup({ value: '48' });

			await clickSlot(code, 4);

			expect(ringed(code)).toEqual([2]);
			expect(withCaret(code)).toEqual([2]);
			await userEvent.keyboard('2');
			await expect.element(code).toHaveValue('482');
		});

		it('selects the whole code on a double click', async () => {
			const { code } = await setup({ value: '482913' });

			await userEvent.dblClick(code, { position: slotPosition(code, 2) });

			expect(ringed(code)).toEqual([0, 1, 2, 3, 4, 5]);
		});

		it('selects the characters of the boxes a drag crosses, either way', async () => {
			const { code } = await setup({ value: '482913' });

			await dragSlots(code, 1, 4);
			expect(ringed(code)).toEqual([1, 2, 3, 4]);

			await dragSlots(code, 3, 0);
			expect(ringed(code)).toEqual([0, 1, 2, 3]);
			await userEvent.keyboard('7');
			await expect.element(code).toHaveValue('713');
		});

		it('selects only the characters there are, for a drag onto empty boxes', async () => {
			const { code } = await setup({ value: '482' });

			await dragSlots(code, 1, 5);

			expect([inputOf(code).selectionStart, inputOf(code).selectionEnd]).toEqual([1, 3]);
		});

		it('leaves the caret where the browser put it for a click with no pointer, as from assistive technology', async () => {
			const { code } = await setup({ value: '482913' });
			await focusByTab(code);
			await userEvent.keyboard('{End}');
			// A finger that touches a box and then scrolls away gets no click, so the next click finds
			// its press left over. Playwright has no touch press that works in all three engines.
			touchPress(code, 2);

			// Assistive technology activates the field with a click that has no press of its own.
			inputOf(code).click();

			await expect.poll(() => ringed(code)).toEqual([5]);
			expect([inputOf(code).selectionStart, inputOf(code).selectionEnd]).toEqual([6, 6]);
		});

		it('selects the character of a tapped box once the tap’s click lands', async () => {
			const { code } = await setup({ value: '482913' });
			await focusByTab(code);
			const { x, y } = centerOf(slotsOf(code)[2]);

			// A tap ends in a click where the finger was. Playwright has no touch tap that works in all
			// three engines, so both are dispatched as the browser sends them.
			touchPress(code, 2);
			code
				.element()
				.dispatchEvent(
					new MouseEvent('click', { bubbles: true, detail: 1, clientX: x, clientY: y })
				);

			expect([inputOf(code).selectionStart, inputOf(code).selectionEnd]).toEqual([2, 3]);
			await expect.poll(() => ringed(code)).toEqual([2]);
		});

		it('lands on the input, which covers every box', async () => {
			const { code } = await setup();

			for (const slot of slotsOf(code)) {
				const { x, y } = centerOf(slot);
				expect(document.elementFromPoint(x, y)).toBe(code.element());
			}
			expect(rect(code.element())).toEqual(
				rect(code.element().closest('.otp-field')!.querySelector('.slots')!)
			);
		});
	});

	it('puts the label above the boxes, both at the start', async () => {
		const { code, root } = await setup();
		const label = textRect(page.getByText('Code').element());

		expect(label.left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(slotsOf(code)[0]).left).toBeCloseTo(rect(root()).left, 0);
		expect(rect(slotsOf(code)[0]).top).toBeGreaterThanOrEqual(label.bottom);
	});

	it('lays the boxes out in a row, each a pointer target of at least 24 pixels', async () => {
		const { code } = await setup();
		const slots = slotsOf(code).map(rect);

		for (const [index, slot] of slots.slice(1).entries()) {
			expect(slot.left).toBeGreaterThan(slots[index].right);
			expect(slot.top).toBe(slots[index].top);
		}
		for (const slot of slotsOf(code)) expectMinimumTarget(slot);
	});

	it('starts at the right in right-to-left text, with the code still reading left to right', async () => {
		rightToLeftPage();
		const { code, root } = await setup({ value: '48' });
		const label = textRect(page.getByText('Code').element());
		const slots = slotsOf(code).map(rect);

		expect(label.right).toBeCloseTo(rect(root()).right, 0);
		expect(slots.at(-1)!.right).toBeCloseTo(rect(root()).right, 0);
		expect(slots[0].left).toBeLessThan(slots[1].left);
		expect(shown(code).slice(0, 2)).toEqual(['4', '8']);
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { code } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(code).toBeDisabled();
		});

		it('fades out, with a not-allowed cursor', async () => {
			const { code } = await setup({ disabled: true });
			overrideToken('--ui-opacity-disabled', '0.3');

			expect(getComputedStyle(code.element().parentElement!).opacity).toBe('0.3');
			expect(getComputedStyle(code.element()).cursor).toBe('not-allowed');
		});
	});

	it('draws each box bordered in the border color on the background', async () => {
		const { code } = await setup();
		overrideToken('--ui-color-border', 'oklch(60% 0.1 30)');
		overrideToken('--ui-color-bg', 'oklch(98% 0.01 90)');
		overrideToken('--ui-radius-md', '9px');
		overrideToken('--ui-border-width', '3px');

		for (const slot of slotsOf(code)) {
			const style = getComputedStyle(slot);
			expect(style.borderTopStyle).toBe('solid');
			expect(style.borderTopWidth).toBe('3px');
			expect(style.borderTopColor).toBe('oklch(0.6 0.1 30)');
			expect(style.backgroundColor).toBe('oklch(0.98 0.01 90)');
			expect(style.borderTopLeftRadius).toBe('9px');
		}
	});

	it('keeps the input itself invisible, so only the boxes show its text', async () => {
		const { code } = await setup({ value: '48' });

		expect(getComputedStyle(code.element()).opacity).toBe('0');
	});

	it('takes the surrounding font, in the label and the boxes', async () => {
		const wrapper = fontWrapper();
		await render(OtpField, { target: wrapper, props: { label: 'Code', value: '4' } });
		const code = page.getByRole('textbox');

		expect(fontOf(page.getByText('Code').element())).toEqual(fontOf(wrapper));
		expect(fontOf(slotsOf(code)[0])).toEqual(fontOf(wrapper));
		expect(fontOf(code.element())).toEqual(fontOf(wrapper));
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { code, root } = await setup();
		overrideToken('--ui-space-1', '7px');
		overrideToken('--ui-space-2', '13px');
		overrideToken('--ui-color-fg', 'oklch(40% 0.1 300)');

		const slot = getComputedStyle(slotsOf(code)[0]);
		expect(slot.paddingInlineStart).toBe('13px');
		expect(slot.paddingBlockStart).toBe('13px');
		expect(getComputedStyle(slotsOf(code)[0].parentElement!).columnGap).toBe('13px');
		expect(getComputedStyle(root()).rowGap).toBe('7px');
		expect(getComputedStyle(page.getByText('Code').element()).color).toBe('oklch(0.4 0.1 300)');
		expect(slot.color).toBe('oklch(0.4 0.1 300)');
	});
});

describe('OtpField attributes', () => {
	it('puts class and style on the root, alongside its own class', async () => {
		const { code, root } = await setup({
			class: ['wide', { hidden: false }],
			style: 'width: 30rem'
		});

		expect(root()).toHaveClass('otp-field', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()).width).toBe('480px');
		await expect.element(code).not.toHaveClass('wide');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block }</style>');
		const { root } = await setup({ class: 'block' });

		expect(getComputedStyle(root()).display).toBe('block');
	});

	it('passes other attributes to the input only', async () => {
		const { code, root } = await setup({
			name: 'code',
			title: 'From your text messages',
			'data-testid': 'code'
		});

		await expect.element(code).toHaveAttribute('title', 'From your text messages');
		await expect.element(code).toHaveAttribute('data-testid', 'code');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(root().querySelectorAll('[data-testid]')).toHaveLength(1);
	});

	it('binds ref to the input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(OtpField, {
			label: 'Code',
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('textbox').element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<OtpFieldProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'combobox' },
			// @ts-expect-error `type` is owned.
			{ type: 'password' },
			// @ts-expect-error `inputmode` is owned.
			{ inputmode: 'email' },
			// @ts-expect-error `autocomplete` is owned.
			{ autocomplete: 'off' },
			// @ts-expect-error `spellcheck` is owned.
			{ spellcheck: true },
			// @ts-expect-error `maxlength` is owned.
			{ maxlength: 2 },
			// @ts-expect-error `placeholder` is owned.
			{ placeholder: '000000' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' }
		];
		await setup(Object.assign({}, ...owned) as Partial<OtpFieldProps>);
		const code = page.getByRole('textbox', { name: 'Code' });

		await expect.element(code).not.toHaveAttribute('role');
		await expect.element(code).toHaveAttribute('type', 'text');
		await expect.element(code).toHaveAttribute('inputmode', 'numeric');
		await expect.element(code).toHaveAttribute('autocomplete', 'one-time-code');
		await expect.element(code).toHaveAttribute('spellcheck', 'false');
		await expect.element(code).not.toHaveAttribute('maxlength');
		await expect.element(code).not.toHaveAttribute('placeholder');
		await expect.element(code).not.toHaveAttribute('aria-invalid');
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { code } = await setup({ id: 'sms-code' });

		await expect.element(code).toHaveAttribute('id', 'sms-code');
		await expect.element(code).toHaveAccessibleName('Code');
		await userEvent.click(page.getByText('Code'));
		await expect.element(code).toHaveFocus();
	});

	it('calls a consumer oninput before reporting the change', async () => {
		const oninput = vi.fn();
		const { code, onchange } = await setup({ oninput });
		await focusByTab(code);

		await userEvent.keyboard('4');

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onchange).toHaveBeenCalledExactlyOnceWith('4');
		expect(oninput.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
	});

	it('calls a consumer onclick', async () => {
		const onclick = vi.fn();
		const { code } = await setup({ value: '482913', onclick });

		await clickSlot(code, 2);

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(ringed(code)).toEqual([2]);
	});

	it('calls a consumer onmousedown, and leaves the caret where the browser put it if prevented', async () => {
		const onmousedown = vi.fn((event: MouseEvent) => {
			event.preventDefault();
		});
		const { code } = await setup({ value: '482913', onmousedown });

		await clickSlot(code, 2);

		expect(onmousedown).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(inputOf(code).selectionEnd).toBe(inputOf(code).selectionStart);
	});

	it('calls a consumer onpointermove and onlostpointercapture, still selecting as a drag goes', async () => {
		const onpointermove = vi.fn();
		const onlostpointercapture = vi.fn();
		const { code } = await setup({ value: '482913', onpointermove, onlostpointercapture });

		await dragSlots(code, 1, 3);

		expect(onpointermove).toHaveBeenCalledWith(expect.objectContaining({ type: 'pointermove' }));
		expect(onlostpointercapture).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		expect(ringed(code)).toEqual([1, 2, 3]);
	});

	it('calls a consumer onpointerdown, and leaves the caret where the browser put it if prevented', async () => {
		const onpointerdown = vi.fn((event: PointerEvent) => {
			event.preventDefault();
		});
		const { code } = await setup({ value: '482913', onpointerdown });

		await clickSlot(code, 2);

		expect(onpointerdown).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		expect(inputOf(code).selectionEnd).toBe(inputOf(code).selectionStart);
		// After a press whose `pointerdown` was prevented, WebKit sends no later Tab to the page until
		// another click lands, which would fail the tests after this one.
		await userEvent.click(page.getByText('Code'));
	});

	it('calls a consumer onfocus and onblur, still marking the box', async () => {
		const onfocus = vi.fn();
		const onblur = vi.fn();
		const { code } = await setup({ onfocus, onblur });
		addToBody('<button type="button">After</button>');

		await focusByTab(code);
		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(ringed(code)).toEqual([0]);

		await userEvent.tab();
		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(ringed(code)).toEqual([]);
	});

	it('calls a consumer onselectionchange, still following the selection', async () => {
		const onselectionchange = vi.fn();
		const { code } = await setup({ value: '482', onselectionchange });
		await focusByTab(code);

		await userEvent.keyboard('{Home}');

		await expect.poll(() => onselectionchange.mock.calls.length).toBeGreaterThan(0);
		expect(onselectionchange).toHaveBeenCalledWith(
			expect.objectContaining({ type: 'selectionchange' })
		);
		expect(ringed(code)).toEqual([0]);
	});

	it('passes through handlers it does not use', async () => {
		const onkeydown = vi.fn();
		const { code } = await setup({ onkeydown });
		await focusByTab(code);

		await userEvent.keyboard('4');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
	});
});

describe('OtpField in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof OtpField>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount, rerender } = await render(OtpField, {
			target: form,
			props: { label: 'Code', name: 'code', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const code = page.getByRole('textbox', { name: 'Code' });
		const entries = () => formEntries(form);
		return { form, code, onchange, onsubmit, entries, unmount, rerender };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'We texted it to you.', error: 'That code has expired.' },
			'We texted it to you. That code has expired.',
			true
		],
		['description only', { description: 'We texted it to you.' }, 'We texted it to you.', false],
		['error only', { error: 'That code has expired.' }, 'That code has expired.', true]
	])('links the %s to the field', async (_, props, description, invalid) => {
		const { code } = await setupInForm(props);

		await expectFieldMessages(code, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="resend">Didn’t get it? Ask for another.</p>');
		const { code } = await setupInForm({
			description: 'We texted it to you.',
			error: 'That code has expired.',
			'aria-describedby': 'resend'
		});

		await expect
			.element(code)
			.toHaveAccessibleDescription(
				'We texted it to you. That code has expired. Didn’t get it? Ask for another.'
			);
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { code } = await setupInForm();

		await expect.element(code).not.toHaveAttribute('aria-describedby');
		await expect.element(code).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, field and error in that order', async () => {
		const { code } = await setupInForm({
			description: 'We texted it to you.',
			error: 'That code has expired.'
		});

		expectInDocumentOrder(
			page.getByText('Code', { exact: true }),
			page.getByText('We texted it to you.'),
			code,
			page.getByText('That code has expired.')
		);
	});

	it('draws the description muted and the error and the invalid boxes in the danger color', async () => {
		const { code } = await setupInForm({
			description: 'We texted it to you.',
			error: 'That code has expired.'
		});
		overrideToken('--ui-color-fg-muted', 'oklch(55% 0.05 250)');
		overrideToken('--ui-color-danger', 'oklch(50% 0.2 30)');

		expect(getComputedStyle(page.getByText('We texted it to you.').element()).color).toBe(
			'oklch(0.55 0.05 250)'
		);
		expect(getComputedStyle(page.getByText('That code has expired.').element()).color).toBe(
			'oklch(0.5 0.2 30)'
		);
		for (const slot of slotsOf(code)) {
			expect(getComputedStyle(slot).borderTopColor).toBe('oklch(0.5 0.2 30)');
		}
	});

	it('submits its value under its name', async () => {
		const { entries } = await setupInForm({ value: '482913' });

		expect(entries()).toEqual([['code', '482913']]);
	});

	it('submits an empty string while empty', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['code', '']]);
	});

	it('submits the cleaned-up code', async () => {
		const { code, entries } = await setupInForm();

		await code.fill('482 913');

		expect(entries()).toEqual([['code', '482913']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: '482913', disabled: true });

		expect(entries()).toEqual([]);
	});

	it('submits the form on Enter, as a native text input does', async () => {
		const { code, onsubmit } = await setupInForm();
		await focusByTab(code);

		await userEvent.keyboard('482913{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('blocks submission while required and empty, with the browser’s message on the input', async () => {
		const { form, code } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		expect(inputOf(code).validity.valueMissing).toBe(true);

		await code.fill('482913');

		expect(form.checkValidity()).toBe(true);
	});

	it('submits a code shorter than its length while required, leaving that check to the consumer', async () => {
		const { form, code, entries } = await setupInForm({ required: true });

		await code.fill('482');

		expect(form.checkValidity()).toBe(true);
		expect(entries()).toEqual([['code', '482']]);
	});

	it('links and marks an error that arrives after mount, and unlinks it once cleared', async () => {
		const { code, rerender } = await setupInForm();

		await rerender({ error: 'That code has expired.' });

		await expect.element(code).toHaveAccessibleDescription('That code has expired.');
		await expect.element(code).toHaveAttribute('aria-invalid', 'true');

		await rerender({ error: undefined });

		await expect.element(code).not.toHaveAttribute('aria-describedby');
		await expect.element(code).not.toHaveAttribute('aria-invalid');
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ error: 'That code has expired.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { code, onchange, entries } = await setupInForm({ value: '4829' });
		await code.fill('111111');
		onchange.mockClear();

		await clickReset();

		await expect.element(code).toHaveValue('4829');
		await expect.poll(entries).toEqual([['code', '4829']]);
		expect(shown(code)).toEqual(['4', '8', '2', '9', '', '']);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('4829');
	});

	it('restores a full code on reset without calling oncomplete', async () => {
		const oncomplete = vi.fn();
		const { code, onchange, entries } = await setupInForm({ value: '482913', oncomplete });
		await focusByTab(code);
		await userEvent.keyboard('{End}{Backspace}');
		onchange.mockClear();

		await clickReset();

		await expect.element(code).toHaveValue('482913');
		await expect.poll(entries).toEqual([['code', '482913']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('482913');
		expect(oncomplete).not.toHaveBeenCalled();
	});

	it('restores an initially empty field on reset', async () => {
		const { code, onchange, entries } = await setupInForm();
		await code.fill('4829');
		onchange.mockClear();

		await clickReset();

		await expect.element(code).toHaveValue('');
		await expect.poll(entries).toEqual([['code', '']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});

	it('keeps a value set by the parent through a reset with nothing changed', async () => {
		const { code, onchange, entries } = await setupInForm({ value: '4829' });

		await clickReset();
		await afterReset();

		await expect.element(code).toHaveValue('4829');
		expect(entries()).toEqual([['code', '4829']]);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, code, onchange, unmount } = await setupInForm();
		await code.fill('4829');
		onchange.mockClear();
		const input = inputOf(code);
		await unmount();
		input.hidden = true;
		form.append(input);

		await clickReset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, code, onchange } = await setupInForm();
		await code.fill('4829');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await clickReset();
		await afterReset();

		await expect.element(code).toHaveValue('4829');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm({ value: '4829' });
		form.id = 'sign-in';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(OtpField, {
			target: outside,
			props: { label: 'Backup code', name: 'backup', form: 'sign-in', onchange }
		});
		const backup = page.getByRole('textbox', { name: 'Backup code' });
		await backup.fill('1234');
		expect(entries()).toEqual([
			['code', '4829'],
			['backup', '1234']
		]);
		onchange.mockClear();

		await clickReset();
		await afterReset();

		await expect.element(backup).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('');
	});
});

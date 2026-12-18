import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, server, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Combobox, type ComboboxFilter, type ComboboxOption, type ComboboxProps } from '#lib';
import {
	background,
	expectAccentFocusRing,
	expectAccentHoverTint,
	overrideAccent
} from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import {
	hoverClippedOption,
	hoverOption,
	scrollUnderPointerSettled
} from '../fixtures/option-pointer.js';
import { fontWrapper, largeFontWrapper } from '../fixtures/font.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { textsOf } from '../fixtures/element-texts.js';
import { tabTo } from '../fixtures/focus.js';
import { pickOption } from '../fixtures/pick-option.js';
import { expectFieldFocusRing, expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	formEntries,
	formOnPage,
	expectFieldMessages,
	expectInDocumentOrder,
	requiredMessage
} from '../fixtures/form.js';
import { manyOptions } from '../fixtures/many-options.js';
import { centerOf, isOnTop } from '../fixtures/on-top.js';
import { fruits } from '../fixtures/fruits.js';
import { capRect, expectScrolledIntoView, middleOf, rect } from '../fixtures/rect.js';
import { forceColors, resolvedLength, systemColors } from '../fixtures/system-colors.js';
import { textSnippet } from '../fixtures/text-snippet.js';
import { expectOptionLook, overrideToken } from '../fixtures/tokens.js';
import { wait } from '../fixtures/wait.js';

async function setup(props: Partial<ComponentProps<typeof Combobox>> = {}) {
	const onchange = vi.fn();
	const result = await render(Combobox, { label: 'Fruit', options: fruits, onchange, ...props });
	const input = page.getByRole('combobox', { name: 'Fruit' });
	return { ...result, input, onchange };
}

/** Asserts the input points assistive technology at `option`, the highlighted one. */
const expectActive = (option: string | Element) =>
	expect
		.element(page.getByRole('combobox'))
		.toHaveAttribute(
			'aria-activedescendant',
			typeof option === 'string'
				? page.getByRole('option', { name: option, exact: true }).element().id
				: option.id
		);

const optionNames = () =>
	page
		.getByRole('option')
		.all()
		.map((option) => option.element().textContent.trim());

describe('Combobox', () => {
	it('lays out and frames its control as every field does, whatever a consumer passes', async () => {
		// A consumer's attribute can't take the frame away.
		const { input } = await setup({ 'data-ui-field-input': null });

		expectFieldLayout(input.element().closest('.combobox')!);
		expectFieldFrame(input.element());
	});

	it('draws the focus ring every field does for keyboard focus', async () => {
		const { input } = await setup();

		await expectFieldFocusRing(input);
	});

	it('pads, rounds and fades its options as every listbox does', async () => {
		const { input } = await setup();
		await input.click();

		expectOptionLook(
			page.getByRole('option', { name: 'Apple' }).element(),
			page.getByRole('option', { name: 'Banana' }).element()
		);
	});

	it('starts collapsed and shows the selected label', async () => {
		const { input } = await setup({ value: ['apricot'] });

		await expect.element(input).toHaveValue('Apricot');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
	});

	it('filters options as the user types', async () => {
		const { input } = await setup();

		await input.fill('ap');

		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await expect.poll(optionNames).toEqual(['Apple', 'Apricot']);
	});

	it('exposes the list as the popup of an autocompleting input', async () => {
		const { input } = await setup();

		await input.click();

		const listbox = page.getByRole('listbox', { name: 'Fruit' });
		await expect.element(input).toHaveAttribute('aria-controls', listbox.element().id);
		await expect.element(input).toHaveAttribute('aria-autocomplete', 'list');
	});

	it('shows a value set by the parent', async () => {
		const { rerender } = await render(Combobox, {
			label: 'Fruit',
			options: fruits,
			value: ['apple']
		});

		await rerender({ value: ['blueberry'] });

		await expect.element(page.getByRole('combobox')).toHaveValue('Blueberry');
	});

	it('writes the selected value back through bind:value', async () => {
		let bound = ['apple'];
		await render(Combobox, {
			label: 'Fruit',
			options: fruits,
			get value() {
				return bound;
			},
			set value(next) {
				bound = next;
			}
		});
		await page.getByRole('combobox').click();

		await page.getByRole('option', { name: 'Apricot' }).click();

		expect(bound).toEqual(['apricot']);
	});

	it('can be disabled, faded with a not-allowed cursor', async () => {
		const { input } = await setup({ disabled: true });
		overrideToken('--ui-opacity-disabled', '0.3');

		await expect.element(input).toBeDisabled();
		const style = getComputedStyle(input.element());
		expect([style.opacity, style.cursor]).toEqual(['0.3', 'not-allowed']);
	});

	it('moves the active option with the arrow keys, skipping disabled ones', async () => {
		const { input } = await setup();
		await input.click();

		await userEvent.keyboard('{ArrowDown}');
		await expect
			.element(page.getByRole('option', { name: 'Apple' }))
			.toHaveAttribute('aria-selected', 'true');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		const blueberry = page.getByRole('option', { name: 'Blueberry' });
		await expect.element(blueberry).toHaveAttribute('aria-selected', 'true');
		await expect.element(input).toHaveAttribute('aria-activedescendant', blueberry.element().id);
	});

	it.each([
		['a click', (input: Locator) => input.click()],
		['ArrowDown', () => userEvent.keyboard('{Tab}{ArrowDown}')],
		['Alt+ArrowDown', () => userEvent.keyboard('{Tab}{Alt>}{ArrowDown}{/Alt}')]
	])('highlights the current value when opened with %s', async (_, open) => {
		const { input } = await setup({ value: ['apricot'] });

		await open(input);

		await expect
			.element(page.getByRole('option', { name: 'Apricot' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.poll(() => page.getByRole('option', { selected: true }).all()).toHaveLength(1);
	});

	it('starts from the first enabled option when the current value is disabled', async () => {
		const { input } = await setup({ value: ['banana'] });
		await userEvent.tab();

		await userEvent.keyboard('{ArrowDown}');

		await expect
			.element(page.getByRole('option', { name: 'Apple' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
	});

	it('closes the list on Alt+ArrowUp, keeping the typed text', async () => {
		const { input } = await setup();
		await input.fill('ap');

		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');

		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		await expect.element(input).toHaveValue('ap');
	});

	it.each(['ArrowLeft', 'ArrowRight', 'Home', 'End'])(
		'returns focus to the text on %s, so Enter no longer selects',
		async (key) => {
			const { input, onchange } = await setup();
			await input.fill('ap');
			await userEvent.keyboard('{ArrowDown}');
			await expect.element(input).toHaveAttribute('aria-activedescendant');

			await userEvent.keyboard(`{${key}}{Enter}`);

			await expect.element(input).not.toHaveAttribute('aria-activedescendant');
			expect(onchange).not.toHaveBeenCalled();
		}
	);

	it('moves up from the end of the list with ArrowUp, skipping disabled options', async () => {
		const { input } = await setup();
		await input.click();

		await userEvent.keyboard('{ArrowUp}');
		await expect
			.element(page.getByRole('option', { name: 'Blueberry' }))
			.toHaveAttribute('aria-selected', 'true');

		await userEvent.keyboard('{ArrowUp}');
		await expect
			.element(page.getByRole('option', { name: 'Apricot' }))
			.toHaveAttribute('aria-selected', 'true');
	});

	it('moves on from the highlighted current value with ArrowDown', async () => {
		const { input } = await setup({ value: ['apricot'] });
		await input.click();

		await userEvent.keyboard('{ArrowDown}');

		await expect
			.element(page.getByRole('option', { name: 'Blueberry' }))
			.toHaveAttribute('aria-selected', 'true');
	});

	it('keeps the highlight on Alt+ArrowDown when the list is already open', async () => {
		const { input } = await setup();
		await input.fill('ap');
		await userEvent.keyboard('{ArrowDown}');

		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

		await expect
			.element(page.getByRole('option', { name: 'Apple' }))
			.toHaveAttribute('aria-selected', 'true');
	});

	it('clears the highlight when the user keeps typing', async () => {
		const { input } = await setup();
		await input.fill('ap');
		await userEvent.keyboard('{ArrowDown}');

		await userEvent.keyboard('r');

		await expect.element(input).toHaveValue('apr');
		await expect.element(input).not.toHaveAttribute('aria-activedescendant');
	});

	it('shows every option again when reopened after a selection', async () => {
		const { input } = await setup();
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');

		await input.click();

		await expect.poll(optionNames).toEqual(['Apple', 'Apricot', 'Banana', 'Blueberry']);
	});

	it('opens without highlighting an option on Alt+ArrowDown', async () => {
		const { input } = await setup();
		await userEvent.tab();

		await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await expect.element(input).not.toHaveAttribute('aria-activedescendant');
	});

	it('selects the active option with Enter', async () => {
		const { input, onchange } = await setup();
		await input.fill('blue');

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expect.element(input).toHaveValue('Blueberry');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['blueberry']);
	});

	it('selects an option on click without losing focus', async () => {
		const { input, onchange } = await setup();
		await input.click();

		await page.getByRole('option', { name: 'Apricot' }).click();

		await expect.element(input).toHaveValue('Apricot');
		await expect.element(input).toHaveFocus();
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apricot']);
	});

	it('ignores clicks on disabled options', async () => {
		const { input, onchange } = await setup();
		await input.click();

		await page.getByRole('option', { name: 'Banana' }).click({ force: true });

		await expect.element(input).toHaveValue('');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('highlights the option under the pointer, but not a disabled one', async () => {
		const { input } = await setup();
		await input.click();

		const blueberry = page.getByRole('option', { name: 'Blueberry' });
		await hoverOption(blueberry);
		await expectActive('Blueberry');
		expect(background(blueberry.element())).not.toBe(
			background(page.getByRole('option', { name: 'Apple' }).element())
		);

		await hoverOption(page.getByRole('option', { name: 'Banana' }));
		await expectActive('Blueberry');
	});

	it('skips a disabled option under the pointer in a filtered list', async () => {
		// Banana comes first once filtered, where an enabled option sits in the whole list.
		const { input } = await setup();
		await input.fill('b');
		await expect.poll(optionNames).toEqual(['Banana', 'Blueberry']);

		await hoverOption(page.getByRole('option', { name: 'Banana' }));

		await expect.element(input).not.toHaveAttribute('aria-activedescendant');
	});

	it('shares one highlight between the pointer and the keys', async () => {
		const { input, onchange } = await setup();
		await input.click();
		await hoverOption(page.getByRole('option', { name: 'Blueberry' }));

		await userEvent.keyboard('{ArrowUp}');
		await expectActive('Apricot');

		await hoverOption(page.getByRole('option', { name: 'Apple' }));
		await userEvent.keyboard('{Enter}');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple']);
	});

	it('does not scroll an option the pointer highlights into view', async () => {
		// A height no whole number of options fills, so one option is cut off at the bottom.
		const { input } = await setup({
			options: manyOptions(50),
			style: '--combobox-max-block-size: 10.3rem'
		});
		await input.click();
		const listbox = page.getByRole('listbox');

		const clipped = await hoverClippedOption(listbox);

		await expectActive(clipped);
		expect(listbox.element().scrollTop).toBe(0);
	});

	it('keeps the highlight the keys move while the list scrolls under a resting pointer', async () => {
		const { input } = await setup({
			options: manyOptions(50),
			style: '--combobox-max-block-size: 10.3rem'
		});
		await input.click();
		await hoverOption(page.getByRole('option', { name: 'Option 1', exact: true }));

		await userEvent.keyboard('{ArrowDown>8}');
		await scrollUnderPointerSettled();

		await expectActive('Option 9');
	});

	it('scrolls the option a key highlights after the pointer into view', async () => {
		const { input } = await setup({
			options: manyOptions(50),
			style: '--combobox-max-block-size: 10.3rem'
		});
		await input.click();
		const listbox = page.getByRole('listbox');
		const clipped = await hoverClippedOption(listbox);
		const next = clipped.nextElementSibling as HTMLElement;

		await userEvent.keyboard('{ArrowDown}');

		await expectActive(next);
		expectScrolledIntoView(next, listbox.element());
	});

	it('opens scrolled to the selected option after the pointer last highlighted one', async () => {
		const { input, rerender } = await setup({ options: manyOptions(50) });
		await input.click();
		await page.getByRole('option', { name: 'Option 1', exact: true }).click();
		await rerender({ value: ['40'] });

		await input.click();

		const option40 = page.getByRole('option', { name: 'Option 40' });
		await expectActive('Option 40');
		expectScrolledIntoView(option40.element(), page.getByRole('listbox').element());
	});

	it('does not fire onchange when reselecting the current value', async () => {
		const { input, onchange } = await setup({ value: ['apple'] });
		await input.click();

		await page.getByRole('option', { name: 'Apple' }).click();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('restores the label when the current value is picked again after typing', async () => {
		const { input, onchange } = await setup({ value: ['apple'] });
		await input.fill('ap');

		await page.getByRole('option', { name: 'Apple' }).click();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('reverts typed text on Escape, then clears the value on a second Escape', async () => {
		const { input, onchange } = await setup({ value: ['apple'] });
		await input.fill('blu');

		await userEvent.keyboard('{Escape}');
		await expect.element(input).toHaveValue('Apple');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');

		await userEvent.keyboard('{Escape}');
		await expect.element(input).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith([]);
	});

	it('reverts unfinished text on blur', async () => {
		const { input, onchange } = await setup({ value: ['apple'] });
		await input.fill('blu');

		await userEvent.tab();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it.each([
		['emptied', ''],
		['left blank', '   ']
	])('clears the value when the text is %s and the input loses focus', async (_, text) => {
		const { input, onchange } = await setup({ value: ['apple'] });
		await input.fill(text);

		await userEvent.tab();

		await expect.element(input).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith([]);
	});

	it('renders the empty snippet when nothing matches', async () => {
		const empty = createRawSnippet((query: () => string) => ({
			render: () => `<span>No fruit matches "${query()}"</span>`
		}));
		const { input } = await setup({ empty });
		await expect.element(page.getByRole('status')).toBeEmptyDOMElement();

		await input.fill('kiwi');

		await expect.element(page.getByRole('status')).toHaveTextContent('No fruit matches "kiwi"');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
	});

	it('uses a custom filter', async () => {
		const startsWith: ComboboxFilter = (option, query) => option.label.startsWith(query);
		const { input } = await setup({ filter: startsWith });

		await input.fill('A');

		await expect.poll(optionNames).toEqual(['Apple', 'Apricot']);
	});

	it('renders options with the option snippet', async () => {
		const option = createRawSnippet((fruit: () => ComboboxOption) => ({
			render: () => `<span>${fruit().label} (${fruit().value})</span>`
		}));
		const { input } = await setup({ option });

		await input.click();

		await expect.element(page.getByRole('option', { name: 'Apple (apple)' })).toBeInTheDocument();
	});

	it.each([
		[
			'description',
			'--ui-color-fg-muted',
			'oklch(0.5 0.015 258)',
			{ description: 'Pick one.' },
			'Pick one.'
		],
		[
			'error',
			'--ui-color-danger',
			'oklch(0.52 0.2 27)',
			{ error: 'Choose a fruit.' },
			'Choose a fruit.'
		]
	])('colors the %s text with %s', async (_, token, initial, props, text) => {
		await setup(props);
		const color = () => getComputedStyle(page.getByText(text).element()).color;
		expect(color()).toBe(initial);

		overrideToken(token, 'oklch(50% 0.2 140)');

		expect(color()).toBe('oklch(0.5 0.2 140)');
	});

	it('draws the border with --ui-color-danger given an error', async () => {
		const { input } = await setup({ error: 'Choose a fruit.' });
		const border = () => getComputedStyle(input.element()).borderTopColor;
		expect(border()).toBe('oklch(0.52 0.2 27)');

		overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');

		expect(border()).toBe('oklch(0.5 0.2 140)');
	});

	it('takes the dark token values in a dark color-scheme subtree', async () => {
		const { container, input } = await setup({ error: 'Choose a fruit.' });
		const error = () => getComputedStyle(page.getByText('Choose a fruit.').element()).color;
		const border = () => getComputedStyle(input.element()).borderTopColor;

		container.style.colorScheme = 'dark';

		expect(error()).toBe('oklch(0.72 0.16 27)');
		expect(border()).toBe('oklch(0.72 0.16 27)');

		container.style.setProperty(
			'--ui-color-danger',
			'light-dark(oklch(50% 0.2 140), oklch(80% 0.1 140))'
		);

		expect(error()).toBe('oklch(0.8 0.1 140)');
	});

	it('keeps the usual border when only a native constraint fails after editing', async () => {
		const { input } = await setup({ required: true });
		await input.fill('x');
		await input.clear();
		await userEvent.tab();
		await expect.element(input).toBeInvalid();

		expect(getComputedStyle(input.element()).borderTopColor).toBe('oklch(0.649 0.015 262)');
	});

	it('opens the list directly below the input, over the error', async () => {
		const { input } = await setup({ error: 'Choose a fruit.' });

		await input.click();

		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		const field = input.element().getBoundingClientRect();
		const error = page.getByText('Choose a fruit.').element().getBoundingClientRect();
		expect(listbox.top).toBeGreaterThanOrEqual(field.bottom);
		expect(listbox.top).toBeLessThan(error.bottom);
	});

	it('shows the whole list inside a container that clips its overflow', async () => {
		const { container, input } = await setup();
		container.style.cssText = 'height: 5rem; overflow: hidden';

		await input.click();

		expect(isOnTop(page.getByRole('option', { name: 'Blueberry' }).element())).toBe(true);
	});

	it('opens the list above the input near the bottom of the viewport', async () => {
		const { container, input } = await setup();
		container.style.paddingTop = 'calc(100vh - 8rem)';

		await input.click();

		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		expect(listbox.bottom).toBeLessThanOrEqual(input.element().getBoundingClientRect().top);
		expect(listbox.top).toBeGreaterThanOrEqual(0);
	});

	it('keeps a list that fits below the input there, despite more room above', async () => {
		const { container, input } = await setup();
		container.style.paddingTop = '60vh';

		await input.click();

		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		expect(listbox.top).toBeGreaterThanOrEqual(input.element().getBoundingClientRect().bottom);
	});

	it('shrinks a list too tall for either side to fit below the input', async () => {
		const many = manyOptions(200);
		const { container, input } = await setup({
			options: many,
			style: '--combobox-max-block-size: 200rem'
		});
		container.style.paddingTop = '30vh';

		await input.click();

		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		expect(listbox.top).toBeGreaterThanOrEqual(input.element().getBoundingClientRect().bottom);
		expect(listbox.bottom).toBeLessThanOrEqual(window.innerHeight);
	});

	it.each([
		['ltr', 'right', (field: DOMRect, chevron: DOMRect) => field.right - chevron.right],
		['rtl', 'left', (field: DOMRect, chevron: DOMRect) => chevron.left - field.left]
	] as const)(
		"in %s, puts the chevron a fixed gap inside the input's %s padding, centred vertically",
		async (dir, side, outerGap) => {
			const { container, input } = await setup();
			container.dir = dir;

			const field = input.element().getBoundingClientRect();
			const padding = parseFloat(
				getComputedStyle(input.element()).getPropertyValue(`padding-${side}`)
			);
			const chevron = input
				.element()
				.closest('.control')!
				.querySelector('.chevron')!
				.getBoundingClientRect();

			const outer = outerGap(field, chevron);
			expect(outer).toBeCloseTo(12, 0);
			expect(outer + chevron.width).toBeLessThanOrEqual(padding);
			// Within half a pixel: WebKit snaps the chevron to a whole pixel where the control's odd
			// height puts its line at a half one.
			expect(
				Math.abs(chevron.y + chevron.height / 2 - (field.y + field.height / 2))
			).toBeLessThanOrEqual(0.5);
		}
	);

	/**
	 * The cap height of a one-line input's text, which no text node holds: a stand-in line in the
	 * input's font, shifted to the middle of the input's content box, where engines centre its text.
	 */
	function inputCapRect(input: HTMLInputElement) {
		const style = getComputedStyle(input);
		const line = addToBody('<div>Apple</div>') as HTMLElement;
		line.style.cssText = `position: absolute; top: 0; font-family: ${style.fontFamily}; font-size: ${style.fontSize}; line-height: ${style.lineHeight}`;
		const cap = capRect(line.firstChild!);
		const box = rect(input);
		const top = box.top + input.clientTop + parseFloat(style.paddingTop);
		const height =
			input.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
		const shift = top + height / 2 - middleOf(rect(line));
		return new DOMRect(cap.x, cap.y + shift, cap.width, cap.height);
	}

	it.each([
		['a surrounding font', fontWrapper],
		['a large font', largeFontWrapper]
	])(
		"in %s, centres the chevron on the text's cap height, as tall and stroked like the text",
		async (_, wrapper) => {
			await render(Combobox, { target: wrapper(), props: { label: 'Fruit', options: fruits } });
			const input = page.getByRole('combobox', { name: 'Fruit' }).element() as HTMLInputElement;
			const chevron = input.closest('.control')!.querySelector<SVGSVGElement>('.chevron')!;
			const cap = inputCapRect(input);

			expectTextSizedIcon(chevron, cap);
			// The text stops short of the chevron, however large the font.
			const endPadding = parseFloat(getComputedStyle(input).paddingRight);
			expect(rect(input).right - rect(chevron).left).toBeLessThanOrEqual(endPadding);
		}
	);

	it('lets a press on the chevron through to the input', async () => {
		const { input } = await setup();
		const { x, y } = centerOf(input.element().closest('.control')!.querySelector('.chevron')!);

		expect(document.elementFromPoint(x, y)).toBe(input.element());
	});

	// With matchWidth: 'exact' the list's edges match the input's whatever the direction; the popup's
	// own tests prove start and end mirror. This one proves the list still opens in place.
	it('opens the list under the input, at its width, on a right-to-left page', async () => {
		rightToLeftPage();
		const { input } = await setup();

		await input.click();

		const field = input.element().getBoundingClientRect();
		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		expect([listbox.left, listbox.right]).toEqual([field.left, field.right]);
		expect(listbox.top).toBeGreaterThanOrEqual(field.bottom);
	});

	it('caps the list at --ui-listbox-max-block-size', async () => {
		const { input } = await setup({ options: manyOptions(50) });
		overrideToken('--ui-listbox-max-block-size', '5rem');

		await input.click();

		expect(page.getByRole('listbox').element().getBoundingClientRect().height).toBeCloseTo(80, 0);
	});

	it('is at least 16rem wide by default', async () => {
		const { input } = await setup();

		const root = input.element().closest('.combobox')!;
		expect(root.getBoundingClientRect().width).toBeGreaterThanOrEqual(256);
	});

	it('caps the list at --combobox-max-block-size', async () => {
		const many = manyOptions(50);
		const { input } = await setup({ options: many, style: '--combobox-max-block-size: 5rem' });

		await input.click();

		expect(page.getByRole('listbox').element().getBoundingClientRect().height).toBeCloseTo(80, 0);
	});

	it('matches the width of the field, chevron included, even with a longer label', async () => {
		const long = { value: 'long', label: 'Very long fruit name '.repeat(10) };
		const { input } = await setup({ options: [...fruits, long], style: 'width: 16rem' });

		await input.click();

		const field = input.element().getBoundingClientRect();
		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		expect([listbox.left, listbox.width]).toEqual([field.left, field.width]);
	});

	it('shows the empty state below the input, at its width, past a clipping container', async () => {
		const { container, input } = await setup({ empty: textSnippet('No match') });
		container.style.cssText = 'height: 5rem; overflow: hidden';

		await input.fill('kiwi');

		const text = page.getByText('No match').element();
		const field = input.element().getBoundingClientRect();
		const message = page.getByRole('status').element().firstElementChild!.getBoundingClientRect();
		expect(message.top).toBeGreaterThanOrEqual(field.bottom);
		expect([message.left, message.width]).toEqual([field.left, field.width]);
		expect(isOnTop(text)).toBe(true);
	});

	it('opens each list under its own field when there are two', async () => {
		const { input } = await setup();
		const { container } = await render(Combobox, { label: 'Dessert', options: fruits });
		container.style.paddingLeft = '20rem';

		await input.click();

		const field = input.element().getBoundingClientRect();
		const listbox = page.getByRole('listbox', { name: 'Fruit' }).element().getBoundingClientRect();
		expect(listbox.left).toBeCloseTo(field.left);
		expect(listbox.top).toBeGreaterThanOrEqual(field.bottom);
	});

	it('shows the list only while expanded', async () => {
		const { input } = await setup({ empty: textSnippet('No match') });
		const listbox = page.getByRole('listbox', { includeHidden: true });
		await expect.element(listbox).not.toBeVisible();

		await input.click();
		await expect.element(listbox).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await expect.element(listbox).not.toBeVisible();

		await input.fill('kiwi');
		await expect.element(page.getByText('No match')).toBeVisible();
		await expect.element(listbox).not.toBeVisible();
	});

	it('closes without errors when taken off the page while open', async () => {
		const onerror = vi.fn();
		window.addEventListener('error', onerror);
		onTestFinished(() => window.removeEventListener('error', onerror));
		const { container, input } = await setup();
		await input.click();

		container.remove();
		await wait();

		expect(onerror).not.toHaveBeenCalled();
	});

	it('marks the active option with the system highlight colors in forced colors mode', async () => {
		await forceColors();
		const { input } = await setup();
		await userEvent.click(input);
		await userEvent.keyboard('{ArrowDown}');

		const [active, inactive] = page
			.getByRole('option')
			.all()
			.map((option) => option.element());
		await expect.element(active).toHaveAttribute('aria-selected', 'true');
		const highlight = systemColors('Highlight', 'HighlightText');
		const style = getComputedStyle(active);
		expect([style.backgroundColor, style.color]).toEqual(highlight);
		expect(getComputedStyle(inactive).backgroundColor).not.toBe(highlight[0]);
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { input } = await setup();
		const radius = () => getComputedStyle(input.element()).borderTopLeftRadius;
		expect(radius()).toBe('6px');

		overrideToken('--ui-radius-md', '12px');

		expect(radius()).toBe('12px');
	});
});

describe('Combobox attributes', () => {
	const input = () => page.getByRole('combobox', { name: 'Fruit' }).element();
	const root = () => input().closest('.combobox');
	const hiddenInput = () => input().parentElement!.querySelector('input[type="hidden"]');

	it('puts class and style on the root, alongside its own class', async () => {
		const { input } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toContainElement(input.element());
		expect(root()).toHaveClass('combobox', 'wide');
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
		const { input } = await setup({
			name: 'fruit',
			'data-testid': 'fruit',
			inputmode: 'search',
			title: 'Pick a fruit'
		});

		await expect.element(input).toHaveAttribute('data-testid', 'fruit');
		await expect.element(input).toHaveAttribute('inputmode', 'search');
		await expect.element(input).toHaveAttribute('title', 'Pick a fruit');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(hiddenInput()).not.toHaveAttribute('data-testid');
		expect(hiddenInput()).not.toHaveAttribute('title');
	});

	it('binds ref to the visible input', async () => {
		let ref: HTMLInputElement | null | undefined;
		await render(Combobox, {
			label: 'Fruit',
			options: fruits,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(page.getByRole('combobox', { name: 'Fruit' }).element());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<ComboboxProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'password' },
			// @ts-expect-error `role` is owned.
			{ role: 'textbox' },
			// @ts-expect-error `autocomplete` is owned.
			{ autocomplete: 'on' },
			// @ts-expect-error `aria-autocomplete` is owned.
			{ 'aria-autocomplete': 'none' },
			// @ts-expect-error `aria-expanded` is owned.
			{ 'aria-expanded': 'true' },
			// @ts-expect-error `aria-controls` is owned.
			{ 'aria-controls': 'elsewhere' },
			// @ts-expect-error `aria-activedescendant` is owned.
			{ 'aria-activedescendant': 'elsewhere' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' },
			// @ts-expect-error `aria-required` is owned.
			{ 'aria-required': 'false' }
		];
		const { input } = await setup(
			Object.assign({ value: ['apple'] }, ...owned) as Partial<ComboboxProps>
		);

		await expect.element(input).toHaveAttribute('role', 'combobox');
		await expect.element(input).not.toHaveAttribute('aria-activedescendant');
		await expect.element(input).toHaveAttribute('type', 'text');
		await expect.element(input).toHaveAttribute('autocomplete', 'off');
		await expect.element(input).toHaveAttribute('aria-autocomplete', 'list');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		await expect.element(input).not.toHaveAttribute('aria-invalid');
		await expect.element(input).not.toHaveAttribute('aria-required');
		await expect.element(input).toHaveValue('Apple');
		const listbox = page.getByRole('listbox', { includeHidden: true });
		await expect.element(input).toHaveAttribute('aria-controls', listbox.element().id);
	});

	it('uses a consumer id for the input, keeping the label linked', async () => {
		const { input } = await setup({ id: 'favourite-fruit' });

		await expect.element(input).toHaveAttribute('id', 'favourite-fruit');
		await expect.element(input).toHaveAccessibleName('Fruit');
	});

	it.each([
		['onclick', MouseEvent, (input: Locator) => input.click()],
		['onkeydown', KeyboardEvent, () => userEvent.keyboard('{Tab}{ArrowDown}')]
	] as const)('runs a consumer %s alongside its own', async (handler, type, open) => {
		const theirs = vi.fn();
		const { input } = await setup({ [handler]: theirs });

		await open(input);

		expect(theirs).toHaveBeenCalledExactlyOnceWith(expect.any(type));
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
	});

	it.each([
		['onclick', MouseEvent, (input: Locator) => input.click()],
		['onkeydown', KeyboardEvent, () => userEvent.keyboard('{Tab}{ArrowDown}')]
	] as const)(
		'skips its own handling when a consumer %s prevents the default',
		async (handler, type, open) => {
			const theirs = vi.fn((event: Event) => {
				event.preventDefault();
			});
			const { input } = await setup({ [handler]: theirs });

			await open(input);

			expect(theirs).toHaveBeenCalledExactlyOnceWith(expect.any(type));
			await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		}
	);

	it('runs a consumer oninput alongside its own, and onblur before it', async () => {
		const oninput = vi.fn();
		const onblur = vi.fn();
		const { input, onchange } = await setup({ value: ['apple'], oninput, onblur });

		await input.fill('');
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await userEvent.tab();

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(onblur.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith([]);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { input } = await setup({ onfocus });

		await input.click();

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

async function setupInForm(props: Partial<ComponentProps<typeof Combobox>> = {}) {
	const { form, onsubmit } = formOnPage();
	const onchange = vi.fn();
	const { unmount, rerender } = await render(Combobox, {
		target: form,
		props: { label: 'Fruit', options: fruits, name: 'fruit', onchange, ...props }
	});
	addFormButtons(form, 'reset', 'submit');
	const input = page.getByRole('combobox', { name: 'Fruit' });
	const entries = () => formEntries(form);
	const reset = clickReset;
	return { form, input, onchange, onsubmit, entries, reset, unmount, rerender };
}

describe('Combobox in a form', () => {
	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Pick one.', error: 'Choose a fruit.' },
			'Pick one. Choose a fruit.',
			true
		],
		['description only', { description: 'Pick one.' }, 'Pick one.', false],
		['error only', { error: 'Choose a fruit.' }, 'Choose a fruit.', true]
	])('links the %s to the input', async (_, props, description, invalid) => {
		const { input } = await setupInForm(props);

		await expectFieldMessages(input, props, description, invalid);
	});

	it.each<[string, { description?: string; error?: string }, string]>([
		[
			'after the description and error',
			{ description: 'Pick one.', error: 'Choose a fruit.' },
			'Pick one. Choose a fruit. In season only.'
		],
		['on its own', {}, 'In season only.']
	])('adds a consumer aria-describedby %s', async (_, props, description) => {
		const hint = document.createElement('p');
		hint.id = 'season';
		hint.textContent = 'In season only.';
		document.body.append(hint);
		onTestFinished(() => {
			hint.remove();
		});

		const { input } = await setupInForm({ ...props, 'aria-describedby': 'season' });

		await expect.element(input).toHaveAccessibleDescription(description);
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { input } = await setupInForm();

		await expect.element(input).not.toHaveAttribute('aria-describedby');
		await expect.element(input).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, input and error in that order', async () => {
		const { input } = await setupInForm({ description: 'Pick one.', error: 'Choose a fruit.' });
		expectInDocumentOrder(
			page.getByText('Fruit', { exact: true }),
			page.getByText('Pick one.'),
			input,
			page.getByText('Choose a fruit.')
		);
	});

	it('submits the value, not the visible label, under its name', async () => {
		const { entries } = await setupInForm({ value: ['apricot'] });

		expect(entries()).toEqual([['fruit', 'apricot']]);
	});

	it('submits the newly selected value', async () => {
		const { input, entries } = await setupInForm({ value: ['apple'] });
		await input.fill('blue');

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expect.poll(entries).toEqual([['fruit', 'blueberry']]);
	});

	it('submits and shows nothing for a value that names no option', async () => {
		const { input, entries } = await setupInForm({ value: ['nope'] });

		await expect.element(input).toHaveValue('');
		expect(entries()).toEqual([['fruit', '']]);
	});

	it('submits an empty string when there is no value', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['fruit', '']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: ['apple'], disabled: true });

		expect(entries()).toEqual([]);
	});

	it('blocks submission while required and empty', async () => {
		const { form, input } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		await expect.element(input).toBeInvalid();
		await expect.element(input).toHaveAccessibleName('Fruit');

		await input.fill('apr');
		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expect.poll(() => form.checkValidity()).toBe(true);
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: ['apple'], error: 'Choose another fruit.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { input, onchange, entries, reset } = await setupInForm({ value: ['apple'] });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();

		await reset();

		await expect.element(input).toHaveValue('Apple');
		await expect.poll(entries).toEqual([['fruit', 'apple']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple']);
	});

	it('keeps showing the label after a reset with nothing changed', async () => {
		const { input, onchange, reset } = await setupInForm({ value: ['apple'] });

		await reset();
		await afterReset();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, input, onchange, reset, unmount } = await setupInForm({ value: ['apple'] });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();
		const element = input.element();
		await unmount();
		// Back in the form, the detached input would pass a leaked listener's form check.
		form.append(element);

		await reset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, input, onchange, reset } = await setupInForm({ value: ['apple'] });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await reset();
		await afterReset();

		await expect.element(input).toHaveValue('Blueberry');
		expect(onchange).not.toHaveBeenCalled();
	});

	it.each([
		['no option is active', 'ap'],
		['nothing matches', 'kiwi']
	])('does not submit on Enter while the popup is open and %s', async (_, text) => {
		const { input, onsubmit } = await setupInForm();
		await input.fill(text);

		await userEvent.keyboard('{Enter}');

		await expect.element(input).toHaveValue(text);
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('does not submit on Enter while the popup is open over untouched text', async () => {
		const { input, onsubmit } = await setupInForm();
		await input.click();
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('does not submit on Enter while the closed popup leaves unfinished text', async () => {
		const { input, onsubmit } = await setupInForm({ required: true });
		await input.fill('xyz');
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');

		await userEvent.keyboard('{Enter}');

		await expect.element(input).toHaveValue('xyz');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('does not submit on the Enter that selects an option', async () => {
		const { input, onsubmit } = await setupInForm();
		await input.fill('blue');

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expect.element(input).toHaveValue('Blueberry');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits on Enter once the popup is closed', async () => {
		const { onsubmit } = await setupInForm({ value: ['apple'] });
		await userEvent.tab();

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});
	it('submits to the form named by form, from outside it', async () => {
		const { form, entries } = await setupInForm();
		form.id = 'checkout';
		const outside = document.createElement('div');
		document.body.append(outside);
		onTestFinished(() => {
			outside.remove();
		});
		await render(Combobox, {
			target: outside,
			props: {
				label: 'Dessert',
				options: fruits,
				name: 'dessert',
				form: 'checkout',
				value: ['apricot']
			}
		});

		expect(entries()).toEqual([
			['fruit', ''],
			['dessert', 'apricot']
		]);
	});

	it('restores its value when the form named by form resets', async () => {
		const { form, reset } = await setupInForm();
		form.id = 'checkout';
		const outside = document.createElement('div');
		document.body.append(outside);
		onTestFinished(() => {
			outside.remove();
		});
		const onchange = vi.fn();
		await render(Combobox, {
			target: outside,
			props: { label: 'Dessert', options: fruits, form: 'checkout', value: ['apricot'], onchange }
		});
		const dessert = page.getByRole('combobox', { name: 'Dessert' });
		await dessert.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();

		await reset();

		await expect.element(dessert).toHaveValue('Apricot');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apricot']);
	});
	async function renderOutside(props: Partial<ComponentProps<typeof Combobox>>) {
		const outside = document.createElement('div');
		document.body.append(outside);
		onTestFinished(() => {
			outside.remove();
		});
		const onchange = vi.fn();
		const result = await render(Combobox, {
			target: outside,
			props: { label: 'Dessert', options: fruits, value: ['apricot'], onchange, ...props }
		});
		const dessert = page.getByRole('combobox', { name: 'Dessert' });
		const pickBlueberry = async () => {
			await dessert.fill('blue');
			await userEvent.keyboard('{ArrowDown}{Enter}');
			onchange.mockClear();
		};
		return { ...result, dessert, onchange, pickBlueberry };
	}

	it('follows a form prop that changes after mount', async () => {
		const { form, reset } = await setupInForm();
		form.id = 'checkout';
		const { dessert, onchange, rerender, pickBlueberry } = await renderOutside({
			form: 'elsewhere'
		});
		await rerender({ form: 'checkout' });
		await pickBlueberry();

		await reset();
		await afterReset();

		await expect.element(dessert).toHaveValue('Apricot');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apricot']);
	});

	it('restores its value when the form named by form is rendered after it', async () => {
		const { dessert, onchange, pickBlueberry } = await renderOutside({ form: 'checkout' });
		await pickBlueberry();
		const { form, reset } = await setupInForm();
		form.id = 'checkout';

		await reset();
		await afterReset();

		await expect.element(dessert).toHaveValue('Apricot');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apricot']);
	});
	it('ignores the reset of another form', async () => {
		const { reset } = await setupInForm();
		const { dessert, onchange, pickBlueberry } = await renderOutside({ form: 'elsewhere' });
		await pickBlueberry();

		await reset();
		await afterReset();

		await expect.element(dessert).toHaveValue('Blueberry');
		expect(onchange).not.toHaveBeenCalled();
	});
	it('restores its value even when a reset handler on the form stops propagation', async () => {
		const { form, input, onchange, reset } = await setupInForm({ value: ['apple'] });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.stopPropagation();
		});

		await reset();
		await afterReset();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple']);
	});
	it('restores its value on reset inside a shadow root', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		onTestFinished(() => {
			host.remove();
		});
		const form = document.createElement('form');
		host.attachShadow({ mode: 'open' }).append(form);
		const onchange = vi.fn();
		await render(Combobox, {
			target: form,
			props: { label: 'Fruit', options: fruits, value: ['apple'], onchange }
		});
		const input = page.getByRole('combobox', { name: 'Fruit' });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();

		form.reset();
		await afterReset();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple']);
	});
});

describe('Combobox with multiple selection', () => {
	const removeFruit = (label: string) => `Remove ${label}`;

	function setupMultiple(props: Partial<ComponentProps<typeof Combobox>> = {}) {
		return setup({ multiple: true, removeButtonLabel: removeFruit, ...props });
	}

	const option = (name: string) => page.getByRole('option', { name });
	const selectedNames = () => textsOf(page.getByRole('option', { selected: true }).elements());
	// The listbox has its own role, so the only list is the selected options'.
	const selection = () => page.getByRole('list');
	const selectionNames = () => textsOf(selection().getByRole('listitem').elements());

	it('marks the list multiselectable and the selected options, not the highlighted one, selected', async () => {
		const { input } = await setupMultiple({ value: ['apricot', 'blueberry'] });

		await input.click();

		await expect.element(page.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
		expect(selectedNames()).toEqual(['Apricot', 'Blueberry']);
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(option('Apple')).toHaveAttribute('data-ui-highlighted');
		expect(selectedNames()).toEqual(['Apricot', 'Blueberry']);
	});

	it('opens on the first selected option', async () => {
		const { input } = await setupMultiple({ value: ['apricot', 'blueberry'] });

		await input.click();

		await expect
			.element(input)
			.toHaveAttribute('aria-activedescendant', option('Apricot').element().id);
	});

	it('leaves a single combobox marking only the highlighted option selected', async () => {
		const { input } = await setup({ value: ['apricot'] });

		await input.click();
		await userEvent.keyboard('{ArrowUp}');

		await expect.element(page.getByRole('listbox')).not.toHaveAttribute('aria-multiselectable');
		expect(selectedNames()).toEqual(['Apple']);
	});

	it('keeps only the first value named in a single combobox', async () => {
		const { input } = await setup({ value: ['blueberry', 'apple'] });

		await expect.element(input).toHaveValue('Apple');
	});

	it('adds a clicked option, in option order, and keeps the list open', async () => {
		const { input, onchange } = await setupMultiple({ value: ['blueberry'] });
		await input.click();

		await option('Apple').click();

		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple', 'blueberry']);
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await expect.element(input).toHaveFocus();
		expect(selectedNames()).toEqual(['Apple', 'Blueberry']);
	});

	it('removes a selected option picked again', async () => {
		const { input, onchange } = await setupMultiple({ value: ['apple', 'blueberry'] });
		await input.click();

		await option('Blueberry').click();

		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple']);
		expect(selectedNames()).toEqual(['Apple']);
	});

	it('scrolls to an option clicked in a filtered list as the whole list comes back', async () => {
		const { input } = await setupMultiple({ options: manyOptions(50) });
		await input.fill('Option 45');

		await option('Option 45').click();

		await expect.poll(() => page.getByRole('option').elements().length).toBe(50);
		await expectActive('Option 45');
		expectScrolledIntoView(option('Option 45').element(), page.getByRole('listbox').element());
	});

	it('toggles the highlighted option on Enter, keeping it highlighted', async () => {
		const { input, onchange } = await setupMultiple();
		await input.click();

		await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await expect.element(option('Apricot')).toHaveAttribute('data-ui-highlighted');

		await userEvent.keyboard('{Enter}');

		expect(onchange.mock.calls).toEqual([[['apricot']], [[]]]);
	});

	it('clears the query and shows every option once a filtered option is picked', async () => {
		const { input } = await setupMultiple();
		await input.fill('blue');

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expect.element(input).toHaveValue('');
		await expect.poll(optionNames).toEqual(['Apple', 'Apricot', 'Banana', 'Blueberry']);
		await expect.element(option('Blueberry')).toHaveAttribute('data-ui-highlighted');
	});

	it('does not pick a disabled option', async () => {
		const { input, onchange } = await setupMultiple();
		await input.click();

		await option('Banana').click({ force: true });

		expect(onchange).not.toHaveBeenCalled();
		expect(selectedNames()).toEqual([]);
	});

	it('shows a check mark on each selected option only', async () => {
		const { input } = await setupMultiple({ value: ['apple'] });
		await input.click();

		const check = (name: string) =>
			getComputedStyle(option(name).element().querySelector('.check')!);
		await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'true');
		expect(check('Apple').visibility).toBe('visible');
		await expect.element(option('Apricot')).toHaveAttribute('aria-selected', 'false');
		expect(check('Apricot').visibility).toBe('hidden');
	});

	it('keeps the input for the query, emptying it on leave without changing the selection', async () => {
		const { input, onchange } = await setupMultiple({ value: ['apple'] });
		await expect.element(input).toHaveValue('');

		await input.fill('blu');
		await userEvent.keyboard('{Tab}');

		await expect.element(input).toHaveValue('');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('keeps the selection when the input loses focus with no text', async () => {
		const { input, onchange } = await setupMultiple({ value: ['apple'] });
		await input.click();

		await userEvent.keyboard('{Tab}');

		expect(onchange).not.toHaveBeenCalled();
		expect(selectionNames()).toEqual(['Apple']);
	});

	it('clears only the query on Escape with the list closed', async () => {
		const { input, onchange } = await setupMultiple({ value: ['apple'] });
		await input.fill('blu');

		await userEvent.keyboard('{Escape}');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		await expect.element(input).toHaveValue('');
		await input.fill('blu');
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}{Escape}');

		await expect.element(input).toHaveValue('');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('lists the selected options below the input, in option order', async () => {
		const { input } = await setupMultiple({ value: ['blueberry', 'apple'] });

		expect(selectionNames()).toEqual(['Apple', 'Blueberry']);
		const field = input.element().getBoundingClientRect();
		expect(selection().element().getBoundingClientRect().top).toBeGreaterThanOrEqual(field.bottom);
	});

	it('describes the input by the selected options, after its description', async () => {
		const { input } = await setupMultiple({
			value: ['blueberry', 'apple'],
			description: 'Pick any.',
			'aria-describedby': 'hint'
		});
		addToBody('<p id="hint">In season.</p>');

		await expect.element(input).toHaveAccessibleDescription('Pick any. Apple Blueberry In season.');
		await page.getByRole('button', { name: 'Remove Apple' }).click();
		await expect.element(input).toHaveAccessibleDescription('Pick any. Blueberry In season.');
	});

	it('lists nothing while nothing is selected, or in a single combobox', async () => {
		await setupMultiple();
		await expect.element(selection()).not.toBeInTheDocument();
		document.body.replaceChildren();

		await setup({ value: ['apple'], removeButtonLabel: removeFruit });

		await expect.element(selection()).not.toBeInTheDocument();
	});

	it('removes a selected option with its remove button and returns focus to the input', async () => {
		const { input, onchange } = await setupMultiple({ value: ['apple', 'blueberry'] });
		const remove = page.getByRole('button', { name: 'Remove Apple' });
		await expect.element(remove).toHaveAttribute('type', 'button');

		await remove.click();

		expect(onchange).toHaveBeenCalledExactlyOnceWith(['blueberry']);
		expect(selectionNames()).toEqual(['Blueberry']);
		await expect.element(input).toHaveFocus();
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
	});

	it('rings and tints its remove buttons with the accent, as every icon button does', async () => {
		await setupMultiple({ value: ['apple'] });
		overrideAccent();
		const remove = page.getByRole('button', { name: 'Remove Apple' });

		await expectAccentHoverTint(remove);
		await tabTo(remove);

		expectAccentFocusRing(remove.element());
	});

	it('fades a disabled remove button', async () => {
		await setupMultiple({ value: ['apple', 'banana'] });
		overrideToken('--ui-opacity-disabled', '0.3');

		const style = (name: string) => getComputedStyle(page.getByRole('button', { name }).element());
		expect(style('Remove Banana').opacity).toBe('0.3');
		expect(style('Remove Banana').cursor).toBe('not-allowed');
		expect(style('Remove Apple').opacity).toBe('1');
	});

	it('shows the check mark at the start of each option, mirrored right to left', async () => {
		const checkSide = async () => {
			const { input } = await setupMultiple({ value: ['apple'] });
			await input.click();
			const row = option('Apple').element().getBoundingClientRect();
			const check = option('Apple').element().querySelector('.check')!.getBoundingClientRect();
			return check.left + check.width / 2 - (row.left + row.width / 2);
		};
		expect(await checkSide()).toBeLessThan(0);
		document.body.replaceChildren();

		rightToLeftPage();

		expect(await checkSide()).toBeGreaterThan(0);
	});

	it('keeps each selected option’s border in forced colors, where its background goes', async () => {
		await forceColors();
		await setupMultiple({ value: ['apple'] });

		const style = getComputedStyle(selection().getByRole('listitem').element());
		expect(style.borderBlockStartStyle).toBe('solid');
		expect(parseFloat(style.borderBlockStartWidth)).toBeGreaterThan(0);
	});

	// Safari has no forced colors mode, so WebKit's emulation leaves an author's colors as they are.
	it.skipIf(server.browser === 'webkit')(
		'draws each selected option’s border in the forced text color',
		async () => {
			await forceColors();
			await setupMultiple({ value: ['apple'] });

			expect(
				getComputedStyle(selection().getByRole('listitem').element()).borderBlockStartColor
			).toBe(systemColors('CanvasText')[0]);
		}
	);

	it('renders no remove buttons without removeButtonLabel', async () => {
		await setupMultiple({ value: ['apple'], removeButtonLabel: undefined });

		expect(selectionNames()).toEqual(['Apple']);
		await expect.element(page.getByRole('button')).not.toBeInTheDocument();
	});

	it('disables the remove buttons when disabled, and for a disabled option', async () => {
		await setupMultiple({ value: ['apple', 'banana'] });
		await expect.element(page.getByRole('button', { name: 'Remove Apple' })).toBeEnabled();
		await expect.element(page.getByRole('button', { name: 'Remove Banana' })).toBeDisabled();
		document.body.replaceChildren();

		await setupMultiple({ value: ['apple'], disabled: true });

		await expect.element(page.getByRole('button', { name: 'Remove Apple' })).toBeDisabled();
	});

	it('puts the remove button at the end of each selected option, mirrored right to left', async () => {
		const endward = async () => {
			await setupMultiple({ value: ['apple'] });
			const item = selection().getByRole('listitem').element().getBoundingClientRect();
			const button = page
				.getByRole('button', { name: 'Remove Apple' })
				.element()
				.getBoundingClientRect();
			return { item, button };
		};
		const ltr = await endward();
		const ltrEndGap = ltr.item.right - ltr.button.right;
		expect(ltr.button.left).toBeGreaterThan(ltr.item.left + ltr.item.width / 2);
		document.body.replaceChildren();

		rightToLeftPage();
		const rtl = await endward();

		expect(rtl.button.right).toBeLessThan(rtl.item.left + rtl.item.width / 2);
		// The button's end margin pulls it toward the item's end edge, whichever side that is.
		expect(rtl.button.left - rtl.item.left).toBeCloseTo(ltrEndGap, 0);
		expect(ltrEndGap).toBeLessThan(resolvedLength('var(--ui-space-2)'));
	});
});

describe('Combobox with multiple selection in a form', () => {
	const setupMultipleInForm = (props: Partial<ComponentProps<typeof Combobox>> = {}) =>
		setupInForm({ multiple: true, ...props });

	it('submits each selected value under its name, in option order', async () => {
		const { entries } = await setupMultipleInForm({ value: ['blueberry', 'apple'] });

		expect(entries()).toEqual([
			['fruit', 'apple'],
			['fruit', 'blueberry']
		]);
	});

	it('submits the newly picked values', async () => {
		const { input, entries } = await setupMultipleInForm({ value: ['apple'] });
		await input.click();

		await page.getByRole('option', { name: 'Blueberry' }).click();

		await expect.poll(entries).toEqual([
			['fruit', 'apple'],
			['fruit', 'blueberry']
		]);
	});

	it('submits nothing while nothing is selected, or when disabled', async () => {
		const { entries } = await setupMultipleInForm();
		expect(entries()).toEqual([]);
		document.body.replaceChildren();

		const disabled = await setupMultipleInForm({ value: ['apple'], disabled: true });

		expect(disabled.entries()).toEqual([]);
	});

	it('submits on Enter with the list closed and no text', async () => {
		const { input, onsubmit } = await setupMultipleInForm({ value: ['apple'] });
		await input.click();
		await userEvent.keyboard('{Escape}');

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).toHaveBeenCalledExactlyOnceWith(expect.any(SubmitEvent));
	});

	it('blocks submission while required and empty, telling assistive technology', async () => {
		const { form, input } = await setupMultipleInForm({ required: true });

		await expect.element(input).toHaveAttribute('aria-required', 'true');
		await expect.element(input).not.toHaveAttribute('required');
		expect(form.checkValidity()).toBe(false);
		await pickOption(input, 'Apple');

		await expect.poll(() => form.checkValidity()).toBe(true);
	});

	it('focuses the input and shows the browser’s message when a submit finds nothing selected', async () => {
		const { input, onsubmit } = await setupMultipleInForm({
			required: true,
			description: 'Pick one.'
		});
		const message = requiredMessage();

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(input).toHaveFocus();
		await expect.element(input).toHaveAccessibleDescription(`Pick one. ${message}`);
		await expect.element(input).toHaveAttribute('aria-invalid', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('clears the browser’s message once an option is picked', async () => {
		const { form, input } = await setupMultipleInForm({ required: true });
		form.checkValidity();
		await expect.element(input).toHaveAttribute('aria-invalid', 'true');

		await pickOption(input, 'Apple');

		await expect.element(input).not.toHaveAttribute('aria-invalid');
	});

	it('restores the initial values on reset, clears the message and reports the change', async () => {
		const { form, input, onchange, entries, reset } = await setupMultipleInForm({
			value: ['apple'],
			required: true
		});
		await pickOption(input, 'Apple');
		form.checkValidity();
		onchange.mockClear();

		await reset();

		await expect.poll(entries).toEqual([['fruit', 'apple']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple']);
		await expect.element(input).not.toHaveAttribute('aria-invalid');
		await expect.element(input).toHaveValue('');
	});

	it('clears the browser’s message on reset to an empty value', async () => {
		const { form, input, reset } = await setupMultipleInForm({ required: true });
		form.checkValidity();
		await expect.element(input).toHaveAttribute('aria-invalid', 'true');

		await reset();

		await expect.element(input).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByText(requiredMessage())).not.toBeInTheDocument();
	});

	it('does not block submission when disabled, even if required', async () => {
		const { form } = await setupMultipleInForm({ required: true, disabled: true });

		expect(form.checkValidity()).toBe(true);
	});

	it('submits to and blocks the form named by form, from outside it', async () => {
		const { form, entries } = await setupMultipleInForm();
		form.id = 'checkout';
		const outside = document.createElement('div');
		document.body.append(outside);
		onTestFinished(() => {
			outside.remove();
		});
		const props = {
			label: 'Dessert',
			options: fruits,
			name: 'dessert',
			form: 'checkout',
			multiple: true
		};
		const { unmount } = await render(Combobox, {
			target: outside,
			props: { ...props, value: ['blueberry', 'apple'] }
		});

		expect(entries()).toEqual([
			['dessert', 'apple'],
			['dessert', 'blueberry']
		]);
		await unmount();

		await render(Combobox, { target: outside, props: { ...props, required: true } });

		expect(form.checkValidity()).toBe(false);
	});

	it('submits only the values that name an option', async () => {
		const { entries } = await setupMultipleInForm({ value: ['nope', 'apricot'] });

		expect(entries()).toEqual([['fruit', 'apricot']]);
	});

	it('shows a consumer error in place of the browser’s message', async () => {
		const { form, input } = await setupMultipleInForm({ required: true, error: 'Pick a fruit.' });

		form.checkValidity();

		await expect.element(input).toHaveAccessibleDescription('Pick a fruit.');
	});

	it('drops the browser’s message once a parent sets a value', async () => {
		const { form, input, rerender } = await setupMultipleInForm({ required: true });
		form.checkValidity();
		await expect.element(input).toHaveAttribute('aria-invalid', 'true');

		await rerender({ value: ['apple'] });

		await expect.element(input).not.toHaveAttribute('aria-invalid');
	});
});

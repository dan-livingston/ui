import { createRawSnippet, type ComponentProps } from 'svelte';
import { countries } from '../fixtures/countries.js';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { commands, page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Select, type SelectOption, type SelectProps } from '#lib';
import { background } from '../fixtures/accent.js';
import { addToBody } from '../fixtures/add-to-body.js';
import {
	hoverClippedOption,
	hoverOption,
	scrollUnderPointerSettled
} from '../fixtures/option-pointer.js';
import { fontWrapper, largeFontWrapper } from '../fixtures/font.js';
import { expectTextSizedIcon } from '../fixtures/svg.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { expectFieldFocusRing, expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
import {
	addFormButtons,
	afterReset,
	clickReset,
	expectFieldMessages,
	expectInDocumentOrder,
	expectInvalidPrevented,
	formEntries,
	formOnPage,
	hiddenConstraint,
	requiredMessage
} from '../fixtures/form.js';
import { fruits } from '../fixtures/fruits.js';
import { manyOptions } from '../fixtures/many-options.js';
import { centerOf, isOnTop } from '../fixtures/on-top.js';
import { focusByTab } from '../fixtures/focus.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { pickOption } from '../fixtures/pick-option.js';
import { capRect, expectScrolledIntoView, labelText, rect } from '../fixtures/rect.js';
import { expectOptionLook, overrideToken } from '../fixtures/tokens.js';
import { typeaheadPause, wait } from '../fixtures/wait.js';

async function setup(props: Partial<ComponentProps<typeof Select>> = {}) {
	const onchange = vi.fn();
	const result = await render(Select, { label: 'Fruit', options: fruits, onchange, ...props });
	const button = page.getByRole('combobox', { name: 'Fruit' });
	return { ...result, button, onchange };
}

/** A select inside an open modal dialog, which Escape closes unless something prevents it. */
async function setupInDialog(props: Partial<ComponentProps<typeof Select>> = {}) {
	const dialog = addToBody('<dialog aria-label="Order"></dialog>') as HTMLDialogElement;
	dialog.showModal();
	await render(Select, { target: dialog, props: { label: 'Fruit', options: fruits, ...props } });
	return { dialog, button: page.getByRole('combobox', { name: 'Fruit' }) };
}

const active = (name: string) =>
	expect
		.element(page.getByRole('option', { name, exact: true }))
		.toHaveAttribute('aria-selected', 'true');

describe('Select', () => {
	it('lays out and frames its control as every field does, whatever a consumer passes', async () => {
		// A consumer's attribute can't take the frame away.
		const { button } = await setup({ 'data-ui-field-input': null });

		expectFieldLayout(button.element().closest('.select')!);
		expectFieldFrame(button.element());
	});

	it('draws the focus ring every field does for keyboard focus', async () => {
		const { button } = await setup();

		await expectFieldFocusRing(button);
	});

	it('pads, rounds and fades its options as every listbox does', async () => {
		const { button } = await setup();
		await button.click();

		expectOptionLook(
			page.getByRole('option', { name: 'Apple' }).element(),
			page.getByRole('option', { name: 'Banana' }).element()
		);
	});

	it('starts collapsed and shows the selected label', async () => {
		const { button } = await setup({ value: 'apricot' });

		await expect.element(button).toHaveTextContent('Apricot');
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
	});

	it('shows the placeholder, in the muted color, while nothing is selected', async () => {
		const { button } = await setup({ placeholder: 'Choose a fruit' });

		await expect.element(button).toHaveTextContent('Choose a fruit');
		const placeholder = page.getByText('Choose a fruit').element();
		expect(getComputedStyle(placeholder).color).toBe('oklch(0.5 0.015 258)');
		overrideToken('--ui-color-fg-muted', 'oklch(50% 0.2 140)');
		expect(getComputedStyle(placeholder).color).toBe('oklch(0.5 0.2 140)');
	});

	it('keeps its height with neither a value nor a placeholder', async () => {
		const { button } = await setup();
		await render(Select, { label: 'Dessert', options: fruits, value: 'apple' });

		const filled = page.getByRole('combobox', { name: 'Dessert' }).element();
		expect(button.element().getBoundingClientRect().height).toBeCloseTo(
			filled.getBoundingClientRect().height,
			0
		);
	});

	it('exposes the list as the popup of a combobox', async () => {
		const { button } = await setup();

		await button.click();

		const listbox = page.getByRole('listbox', { name: 'Fruit' });
		await expect.element(button).toHaveAttribute('aria-controls', listbox.element().id);
		await expect.element(button).toHaveAttribute('aria-haspopup', 'listbox');
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
	});

	it('takes focus without opening when its label is clicked', async () => {
		const { button } = await setup();

		await userEvent.click(page.getByText('Fruit', { exact: true }));

		await expect.element(button).toHaveFocus();
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
	});

	it('keeps an open list as it is when its label is clicked', async () => {
		const { button, onchange } = await setup({ value: 'apple' });
		await button.click();
		await userEvent.keyboard('{ArrowDown}');

		await userEvent.click(page.getByText('Fruit', { exact: true }));

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await active('Apricot');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('toggles the list on click', async () => {
		const { button } = await setup();

		await button.click();
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');

		await button.click();
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
	});

	it('shows the list only while expanded', async () => {
		const { button } = await setup();
		const listbox = page.getByRole('listbox', { includeHidden: true });
		await expect.element(listbox).not.toBeVisible();

		await button.click();
		await expect.element(listbox).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await expect.element(listbox).not.toBeVisible();
	});

	it('shows a value set by the parent', async () => {
		const { rerender, button } = await setup({ value: 'apple' });

		await rerender({ value: 'blueberry' });

		await expect.element(button).toHaveTextContent('Blueberry');
	});

	it('writes the selected value back through bind:value', async () => {
		let bound: string | undefined = 'apple';
		await render(Select, {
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

		expect(bound).toBe('apricot');
	});

	it('can be disabled, faded with a not-allowed cursor, so clicking it does not open the list', async () => {
		const { button } = await setup({ disabled: true });
		overrideToken('--ui-opacity-disabled', '0.3');

		await expect.element(button).toBeDisabled();
		const style = getComputedStyle(button.element());
		expect([style.opacity, style.cursor]).toEqual(['0.3', 'not-allowed']);
		await button.click({ force: true });
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
	});

	it.each([
		['a click', (button: Locator) => button.click()],
		['ArrowDown', () => userEvent.keyboard('{Tab}{ArrowDown}')],
		['ArrowUp', () => userEvent.keyboard('{Tab}{ArrowUp}')],
		['Alt+ArrowDown', () => userEvent.keyboard('{Tab}{Alt>}{ArrowDown}{/Alt}')],
		['Enter', () => userEvent.keyboard('{Tab}{Enter}')],
		['Space', () => userEvent.keyboard('{Tab}[Space]')]
	])('highlights the current value when opened with %s', async (_, open) => {
		const { button } = await setup({ value: 'apricot' });

		await open(button);

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await active('Apricot');
		const apricot = page.getByRole('option', { name: 'Apricot' });
		await expect.element(button).toHaveAttribute('aria-activedescendant', apricot.element().id);
		await expect.poll(() => page.getByRole('option', { selected: true }).all()).toHaveLength(1);
	});

	it.each([
		['no value', undefined],
		['a disabled value', 'banana']
	])('highlights the first enabled option when opened with %s', async (_, value) => {
		const options = [{ value: 'cherry', label: 'Cherry', disabled: true }, ...fruits];
		await setup({ options, value });

		await userEvent.keyboard('{Tab}{ArrowDown}');

		await active('Apple');
	});

	it.each([
		['Home', 'Apple'],
		['End', 'Blueberry']
	])('opens on the first or last enabled option with %s', async (key, name) => {
		const options = [...fruits, { value: 'cherry', label: 'Cherry', disabled: true }];
		const { button } = await setup({ options, value: 'apricot' });

		await userEvent.keyboard(`{Tab}{${key}}`);

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await active(name);
	});

	it('moves the highlight with the arrow keys, skipping disabled options, without wrapping', async () => {
		const { button } = await setup();
		await button.click();
		await active('Apple');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await active('Blueberry');

		await userEvent.keyboard('{ArrowDown}');
		await active('Blueberry');

		await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
		await active('Apple');
	});

	it('moves to the first and last options with Home and End while open', async () => {
		const { button } = await setup({ value: 'apricot' });
		await button.click();

		await userEvent.keyboard('{End}');
		await active('Blueberry');

		await userEvent.keyboard('{Home}');
		await active('Apple');
	});

	it('moves ten options with Page Down and Page Up', async () => {
		const { button } = await setup({ options: manyOptions(30) });
		await button.click();

		await userEvent.keyboard('{PageDown}');
		await active('Option 10');

		await userEvent.keyboard('{PageUp}');
		await active('Option 0');
	});

	it('keeps the page from scrolling on the keys it handles', async () => {
		const { button } = await setup({ options: manyOptions(30) });
		addToBody('<div style="height: 300vh"></div>');
		await button.click();
		const scrolled = document.scrollingElement!.scrollTop;

		await userEvent.keyboard('{PageDown}{End}{Home}[Space][Space]');

		expect(document.scrollingElement!.scrollTop).toBe(scrolled);
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
	});

	it('opens scrolled to a selected option far down the list', async () => {
		const { button } = await setup({ options: manyOptions(50), value: '40' });

		await button.click();

		expectScrolledIntoView(
			page.getByRole('option', { name: 'Option 40' }).element(),
			page.getByRole('listbox').element()
		);
	});

	// A click that doesn't focus the button, as in Safari on macOS or from assistive technology.
	it('takes focus when a click that leaves focus elsewhere opens it', async () => {
		const { button } = await setup();

		(button.element() as HTMLButtonElement).click();

		await expect.element(button).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await active('Apricot');
	});

	it('scrolls the highlighted option into view', async () => {
		const { button } = await setup({ options: manyOptions(50) });
		await button.click();

		await userEvent.keyboard('{End}');

		expectScrolledIntoView(
			page.getByRole('option', { name: 'Option 49' }).element(),
			page.getByRole('listbox').element()
		);
	});

	it.each([
		['Enter', '{Enter}'],
		['Space', '[Space]'],
		['Alt+ArrowUp', '{Alt>}{ArrowUp}{/Alt}']
	])('selects the highlighted option and closes with %s', async (_, keys) => {
		const { button, onchange } = await setup();
		await button.click();
		await userEvent.keyboard('{ArrowDown}');

		await userEvent.keyboard(keys);

		await expect.element(button).toHaveTextContent('Apricot');
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(button).not.toHaveAttribute('aria-activedescendant');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});

	it('selects the highlighted option on Tab, and focus moves on', async () => {
		const { button, onchange } = await setup();
		addToBody('<button type="button">Next</button>');
		await button.click();
		await userEvent.keyboard('{ArrowDown}');

		await userEvent.keyboard('{Tab}');

		await expect.element(button).toHaveTextContent('Apricot');
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByRole('button', { name: 'Next' })).toHaveFocus();
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});

	it('keeps Escape from closing a dialog around an open list', async () => {
		const { dialog, button } = await setupInDialog();
		await button.click();

		await userEvent.keyboard('{Escape}');

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		expect(dialog.open).toBe(true);
	});

	it('closes on Enter when no option can be highlighted', async () => {
		const options = fruits.map((fruit) => ({ ...fruit, disabled: true }));
		const { button, onchange } = await setup({ options });
		await button.click();
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');

		await userEvent.keyboard('{Enter}');

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('closes on Escape without changing the value', async () => {
		const { button, onchange } = await setup({ value: 'apple' });
		await button.click();
		await userEvent.keyboard('{ArrowDown}');

		await userEvent.keyboard('{Escape}');

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(button).toHaveTextContent('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('leaves Escape to a dialog around it while closed', async () => {
		const { dialog, button } = await setupInDialog({ value: 'apple' });
		await focusByTab(button);

		await userEvent.keyboard('{Escape}');

		expect(dialog.open).toBe(false);
	});

	it('selects the highlighted option and closes when focus leaves', async () => {
		const { button, onchange } = await setup({ value: 'apple' });
		// Pinned to a corner, clear of the open list.
		const outside = addToBody(
			'<button type="button" style="position: fixed; inset-block-end: 0; inset-inline-end: 0">Outside</button>'
		);
		await button.click();
		await userEvent.keyboard('{ArrowDown}');

		await userEvent.click(outside);

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(button).toHaveTextContent('Apricot');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});

	it('leaves the value alone when focus leaves after the pointer only crossed the list', async () => {
		const { button, onchange } = await setup({ value: 'apple' });
		// Pinned to a corner, clear of the open list.
		const outside = addToBody(
			'<button type="button" style="position: fixed; inset-block-end: 0; inset-inline-end: 0">Outside</button>'
		);
		await button.click();
		await hoverOption(page.getByRole('option', { name: 'Blueberry' }));
		await active('Blueberry');

		await userEvent.click(outside);

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(button).toHaveTextContent('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('selects the option the pointer highlighted on Tab', async () => {
		const { button, onchange } = await setup({ value: 'apple' });
		addToBody('<button type="button">Next</button>');
		await button.click();
		await hoverOption(page.getByRole('option', { name: 'Blueberry' }));
		await active('Blueberry');

		await userEvent.tab();

		await expect.element(button).toHaveTextContent('Blueberry');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('blueberry');
	});

	it('leaves the value alone when focus leaves a closed select', async () => {
		const { button, onchange } = await setup({ value: 'apple' });
		addToBody('<button type="button">Outside</button>');
		await focusByTab(button);

		await userEvent.tab();

		await expect.element(button).toHaveTextContent('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('selects an option on click without losing focus', async () => {
		const { button, onchange } = await setup();
		await button.click();

		await page.getByRole('option', { name: 'Apricot' }).click();

		await expect.element(button).toHaveTextContent('Apricot');
		await expect.element(button).toHaveFocus();
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});

	it('ignores clicks on disabled options', async () => {
		const { button, onchange } = await setup();
		await button.click();

		await page.getByRole('option', { name: 'Banana' }).click({ force: true });

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('highlights the option under the pointer, but not a disabled one', async () => {
		const { button } = await setup();
		await button.click();

		await hoverOption(page.getByRole('option', { name: 'Blueberry' }));
		await active('Blueberry');
		expect(background(page.getByRole('option', { name: 'Blueberry' }).element())).not.toBe(
			background(page.getByRole('option', { name: 'Apple' }).element())
		);

		await hoverOption(page.getByRole('option', { name: 'Banana' }));
		await active('Blueberry');
	});

	it('shares one highlight between the pointer and the keys', async () => {
		const { button, onchange } = await setup();
		await button.click();
		await hoverOption(page.getByRole('option', { name: 'Blueberry' }));

		await userEvent.keyboard('{ArrowUp}');
		await active('Apricot');

		await hoverOption(page.getByRole('option', { name: 'Apple' }));
		await userEvent.keyboard('{Enter}');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apple');
	});

	it('does not scroll an option the pointer highlights into view', async () => {
		// A height no whole number of options fills, so one option is cut off at the bottom.
		const { button } = await setup({
			options: manyOptions(50),
			style: '--select-max-block-size: 10.3rem'
		});
		await button.click();
		const listbox = page.getByRole('listbox');

		const clipped = await hoverClippedOption(listbox);

		await expect.element(clipped).toHaveAttribute('aria-selected', 'true');
		expect(listbox.element().scrollTop).toBe(0);
	});

	it('keeps the highlight the keys move while the list scrolls under a resting pointer', async () => {
		const { button } = await setup({ options: manyOptions(50) });
		await button.click();
		await hoverOption(page.getByRole('option', { name: 'Option 2', exact: true }));

		await userEvent.keyboard('{End}');
		await scrollUnderPointerSettled();

		await active('Option 49');
	});

	it('scrolls the option a key highlights after the pointer into view', async () => {
		const { button } = await setup({
			options: manyOptions(50),
			style: '--select-max-block-size: 10.3rem'
		});
		await button.click();
		const listbox = page.getByRole('listbox');
		const clipped = await hoverClippedOption(listbox);
		const next = clipped.nextElementSibling as HTMLElement;

		await userEvent.keyboard('{ArrowDown}');

		await expect.element(next).toHaveAttribute('aria-selected', 'true');
		expectScrolledIntoView(next, listbox.element());
	});

	it('opens scrolled to the selected option after the pointer last highlighted one', async () => {
		const { button, rerender } = await setup({ options: manyOptions(50) });
		await button.click();
		await page.getByRole('option', { name: 'Option 1', exact: true }).click();
		await rerender({ value: '40' });

		await button.click();

		await active('Option 40');
		expectScrolledIntoView(
			page.getByRole('option', { name: 'Option 40' }).element(),
			page.getByRole('listbox').element()
		);
	});

	it('does not fire onchange when reselecting the current value', async () => {
		const { button, onchange } = await setup({ value: 'apple' });
		await button.click();

		await page.getByRole('option', { name: 'Apple' }).click();

		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('opens on a typed character and highlights the first enabled option it starts', async () => {
		const { button, onchange } = await setup();
		await focusByTab(button);

		await userEvent.keyboard('b');

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await active('Blueberry');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('cycles through the options a repeated character starts', async () => {
		const { button } = await setup();
		await focusByTab(button);

		await userEvent.keyboard('a');
		await active('Apple');
		await userEvent.keyboard('a');
		await active('Apricot');
		await userEvent.keyboard('a');
		await active('Apple');
	});

	it('matches several characters typed in quick succession', async () => {
		// From Apricot, "a" alone would cycle on to Apple; only "apr" as one search stays.
		const { button } = await setup({ value: 'apricot' });
		await button.click();

		await userEvent.keyboard('apr');

		await active('Apricot');
	});

	it('starts a new search after a pause in typing', async () => {
		const { button } = await setup();
		await button.click();
		await userEvent.keyboard('ap');

		await typeaheadPause();
		await userEvent.keyboard('b');

		await active('Blueberry');
	});

	it('searches on from the selected option when typing opens the list', async () => {
		const { button } = await setup({ value: 'apple' });
		await focusByTab(button);

		await userEvent.keyboard('a');

		await active('Apricot');
	});

	it('keeps the highlight when the typed characters match nothing', async () => {
		const { button } = await setup({ value: 'apricot' });
		await button.click();

		await userEvent.keyboard('z');

		await active('Apricot');
		const apricot = page.getByRole('option', { name: 'Apricot' });
		await expect.element(button).toHaveAttribute('aria-activedescendant', apricot.element().id);
	});

	// Under a full run's load, keys can land further apart than the pause. Typeahead that restarts on
	// every key fails every try.
	it(
		'keeps building one search while each key comes within the pause of the last',
		{ retry: 2 },
		async () => {
			const berries = [
				{ value: 'banana', label: 'Banana' },
				{ value: 'blackberry', label: 'Blackberry' },
				{ value: 'blueberry', label: 'Blueberry' }
			];
			const { button } = await setup({ options: berries });
			await button.click();

			// "u" alone matches nothing, so only "blu" as one search reaches Blueberry.
			await commands.typeSlowly('blu', 100);

			await active('Blueberry');
		}
	);

	// Under a full run's load, keys can land further apart than the pause. Space that selects fails
	// every try.
	it('takes Space as part of a query being typed, not as a selection', { retry: 2 }, async () => {
		const options = countries;
		const onchange = vi.fn();
		await render(Select, { label: 'Country', options, onchange });
		const button = page.getByRole('combobox', { name: 'Country' });
		await button.click();

		await commands.typeSlowly('south s', 0);

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await active('South Sudan');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('renders options with the option snippet', async () => {
		const option = createRawSnippet((fruit: () => SelectOption) => ({
			render: () => `<span>${fruit().label} (${fruit().value})</span>`
		}));
		const { button } = await setup({ option });

		await button.click();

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
		const { button } = await setup({ error: 'Choose a fruit.' });
		const border = () => getComputedStyle(button.element()).borderTopColor;
		expect(border()).toBe('oklch(0.52 0.2 27)');

		overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');

		expect(border()).toBe('oklch(0.5 0.2 140)');
	});

	it('takes the dark token values in a dark color-scheme subtree', async () => {
		const { container, button } = await setup({ error: 'Choose a fruit.' });
		const border = () => getComputedStyle(button.element()).borderTopColor;

		container.style.colorScheme = 'dark';

		expect(border()).toBe('oklch(0.72 0.16 27)');
	});

	it('opens the list directly below the button, over the error', async () => {
		const { button } = await setup({ error: 'Choose a fruit.' });

		await button.click();

		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		const field = button.element().getBoundingClientRect();
		const error = page.getByText('Choose a fruit.').element().getBoundingClientRect();
		expect(listbox.top).toBeGreaterThanOrEqual(field.bottom);
		expect(listbox.top).toBeLessThan(error.bottom);
	});

	it('shows the whole list inside a container that clips its overflow', async () => {
		const { container, button } = await setup();
		container.style.cssText = 'height: 5rem; overflow: hidden';

		await button.click();

		expect(isOnTop(page.getByRole('option', { name: 'Blueberry' }).element())).toBe(true);
	});

	it('opens the list above the button near the bottom of the viewport', async () => {
		const { container, button } = await setup();
		container.style.paddingTop = 'calc(100vh - 8rem)';

		await button.click();

		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		expect(listbox.bottom).toBeLessThanOrEqual(button.element().getBoundingClientRect().top);
		expect(listbox.top).toBeGreaterThanOrEqual(0);
	});

	it('opens the list at least as wide as the button, and wider for a longer label', async () => {
		const long = { value: 'long', label: 'A very long fruit name '.repeat(4) };
		// Sized to their content, not the page, so the longer label makes a wider list.
		const style = 'inline-size: fit-content';
		const { button } = await setup({ style });
		await button.click();
		const field = button.element().getBoundingClientRect();
		const listbox = () => page.getByRole('listbox').element().getBoundingClientRect();
		expect([listbox().left, listbox().width]).toEqual([field.left, field.width]);
		await userEvent.keyboard('{Escape}');

		await render(Select, { label: 'Long', options: [long], style });
		await page.getByRole('combobox', { name: 'Long' }).click();

		const longList = page.getByRole('listbox', { name: 'Long' }).element();
		expect(longList.getBoundingClientRect().width).toBeGreaterThan(field.width);
	});

	it('opens the list under the button, at its start edge, on a right-to-left page', async () => {
		rightToLeftPage();
		const { button } = await setup();

		await button.click();

		const field = button.element().getBoundingClientRect();
		const listbox = page.getByRole('listbox').element().getBoundingClientRect();
		expect(listbox.right).toBeCloseTo(field.right, 0);
		expect(listbox.top).toBeGreaterThanOrEqual(field.bottom);
	});

	it.each([
		['ltr', 'right', (field: DOMRect, chevron: DOMRect) => field.right - chevron.right],
		['rtl', 'left', (field: DOMRect, chevron: DOMRect) => chevron.left - field.left]
	] as const)(
		"in %s, puts the chevron a fixed gap inside the button's %s padding, centred vertically",
		async (dir, side, outerGap) => {
			const { container, button } = await setup();
			container.dir = dir;

			const field = button.element().getBoundingClientRect();
			const padding = parseFloat(
				getComputedStyle(button.element()).getPropertyValue(`padding-${side}`)
			);
			const chevron = button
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

	it.each([
		['a surrounding font', fontWrapper],
		['a large font', largeFontWrapper]
	])(
		"in %s, centres the chevron on the value's cap height, as tall and stroked like the text",
		async (_, wrapper) => {
			await render(Select, {
				target: wrapper(),
				props: { label: 'Fruit', options: fruits, value: 'apple' }
			});
			const button = page.getByRole('combobox', { name: 'Fruit' }).element();
			const chevron = button.closest('.control')!.querySelector<SVGSVGElement>('.chevron')!;
			const cap = capRect(labelText(button.querySelector('.value')!));

			expectTextSizedIcon(chevron, cap);
			// The text stops short of the chevron, however large the font.
			const endPadding = parseFloat(getComputedStyle(button).paddingRight);
			expect(rect(button).right - rect(chevron).left).toBeLessThanOrEqual(endPadding);
		}
	);

	it('lets a press on the chevron through to the button', async () => {
		const { button } = await setup();
		const { x, y } = centerOf(button.element().closest('.control')!.querySelector('.chevron')!);

		expect(document.elementFromPoint(x, y)).toBe(button.element());
	});

	it.each([
		['ltr', 'left'],
		['rtl', 'right']
	] as const)('in %s, starts the label text at the %s', async (dir, side) => {
		const { container, button } = await setup({ value: 'apple' });
		container.dir = dir;

		const field = button.element().getBoundingClientRect();
		const text = button.element().firstElementChild!.getBoundingClientRect();
		const gap = side === 'left' ? text.left - field.left : field.right - text.right;
		expect(gap).toBeCloseTo(13, 0);
	});

	it('caps the list at --ui-listbox-max-block-size', async () => {
		const { button } = await setup({ options: manyOptions(50) });
		overrideToken('--ui-listbox-max-block-size', '5rem');

		await button.click();

		expect(page.getByRole('listbox').element().getBoundingClientRect().height).toBeCloseTo(80, 0);
	});

	it('is at least 16rem wide by default', async () => {
		const { button } = await setup();

		const root = button.element().closest('.select')!;
		expect(root.getBoundingClientRect().width).toBeGreaterThanOrEqual(256);
	});

	it('caps the list at --select-max-block-size', async () => {
		const { button } = await setup({
			options: manyOptions(50),
			style: '--select-max-block-size: 5rem'
		});

		await button.click();

		expect(page.getByRole('listbox').element().getBoundingClientRect().height).toBeCloseTo(80, 0);
	});

	it('closes without errors when taken off the page while open', async () => {
		const onerror = vi.fn();
		window.addEventListener('error', onerror);
		onTestFinished(() => window.removeEventListener('error', onerror));
		const { container, button } = await setup();
		await button.click();

		container.remove();
		await wait();

		expect(onerror).not.toHaveBeenCalled();
	});

	it('marks the highlighted option with the system highlight colors in forced colors mode', async () => {
		await forceColors();
		const { button } = await setup();
		await userEvent.click(button);

		const [highlighted, other] = page
			.getByRole('option')
			.all()
			.map((option) => option.element());
		await expect.element(highlighted).toHaveAttribute('aria-selected', 'true');
		const highlight = systemColors('Highlight', 'HighlightText');
		const style = getComputedStyle(highlighted);
		expect([style.backgroundColor, style.color]).toEqual(highlight);
		expect(getComputedStyle(other).backgroundColor).not.toBe(highlight[0]);
	});

	it('draws the placeholder in GrayText in forced colors mode, unlike a chosen value', async () => {
		await forceColors();
		const { button } = await setup({ placeholder: 'Choose a fruit' });
		const color = () => getComputedStyle(button.element().firstElementChild!).color;
		const [grayText] = systemColors('GrayText');
		expect(color()).toBe(grayText);

		await button.click();
		await page.getByRole('option', { name: 'Apple' }).click();

		expect(color()).not.toBe(grayText);
	});

	it('styles itself with the design tokens, which consumers can override', async () => {
		const { button } = await setup();
		const radius = () => getComputedStyle(button.element()).borderTopLeftRadius;
		expect(radius()).toBe('6px');

		overrideToken('--ui-radius-md', '12px');

		expect(radius()).toBe('12px');
	});
});

describe('Select attributes', () => {
	const button = () => page.getByRole('combobox', { name: 'Fruit' }).element();
	const root = () => button().closest('.select');
	const hiddenInput = () => button().parentElement!.querySelector('input[type="hidden"]');

	it('puts class and style on the root, alongside its own class', async () => {
		const { button } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toContainElement(button.element());
		expect(root()).toHaveClass('select', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()!).width).toBe('480px');
		await expect.element(button).not.toHaveClass('wide');
		await expect.element(button).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block; min-width: 0 }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()!).display).toBe('block');
		expect(getComputedStyle(root()!).minWidth).toBe('0px');
	});

	it('passes other attributes to the button only', async () => {
		const { button } = await setup({
			name: 'fruit',
			'data-testid': 'fruit',
			title: 'Pick a fruit'
		});

		await expect.element(button).toHaveAttribute('data-testid', 'fruit');
		await expect.element(button).toHaveAttribute('title', 'Pick a fruit');
		expect(root()).not.toHaveAttribute('data-testid');
		expect(hiddenInput()).not.toHaveAttribute('data-testid');
		expect(hiddenInput()).not.toHaveAttribute('title');
	});

	it('binds ref to the button', async () => {
		let ref: HTMLButtonElement | null | undefined;
		await render(Select, {
			label: 'Fruit',
			options: fruits,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(button());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<SelectProps>[] = [
			// @ts-expect-error `type` is owned.
			{ type: 'submit' },
			// @ts-expect-error `role` is owned.
			{ role: 'button' },
			// @ts-expect-error `aria-haspopup` is owned.
			{ 'aria-haspopup': 'menu' },
			// @ts-expect-error `aria-expanded` is owned.
			{ 'aria-expanded': 'true' },
			// @ts-expect-error `aria-controls` is owned.
			{ 'aria-controls': 'elsewhere' },
			// @ts-expect-error `aria-activedescendant` is owned.
			{ 'aria-activedescendant': 'elsewhere' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' },
			// @ts-expect-error `aria-required` is owned.
			{ 'aria-required': 'true' }
		];
		const { button } = await setup(
			Object.assign({ value: 'apple' }, ...owned) as Partial<SelectProps>
		);

		await expect.element(button).toHaveAttribute('role', 'combobox');
		await expect.element(button).toHaveAttribute('type', 'button');
		await expect.element(button).toHaveAttribute('aria-haspopup', 'listbox');
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		await expect.element(button).not.toHaveAttribute('aria-activedescendant');
		await expect.element(button).not.toHaveAttribute('aria-invalid');
		await expect.element(button).not.toHaveAttribute('aria-required');
		const listbox = page.getByRole('listbox', { includeHidden: true });
		await expect.element(button).toHaveAttribute('aria-controls', listbox.element().id);
	});

	it('uses a consumer id for the button, keeping the label linked', async () => {
		const { button } = await setup({ id: 'favourite-fruit' });

		await expect.element(button).toHaveAttribute('id', 'favourite-fruit');
		await expect.element(button).toHaveAccessibleName('Fruit');
	});

	it.each([
		['onclick', MouseEvent, (button: Locator) => button.click()],
		['onkeydown', KeyboardEvent, () => userEvent.keyboard('{Tab}{ArrowDown}')]
	] as const)('runs a consumer %s alongside its own', async (handler, type, open) => {
		const theirs = vi.fn();
		const { button } = await setup({ [handler]: theirs });

		await open(button);

		expect(theirs).toHaveBeenCalledExactlyOnceWith(expect.any(type));
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
	});

	it.each([
		['onclick', MouseEvent, (button: Locator) => button.click()],
		['onkeydown', KeyboardEvent, () => userEvent.keyboard('{Tab}{ArrowDown}')]
	] as const)(
		'skips its own handling when a consumer %s prevents the default',
		async (handler, type, open) => {
			const theirs = vi.fn((event: Event) => {
				event.preventDefault();
			});
			const { button } = await setup({ [handler]: theirs });

			await open(button);

			expect(theirs).toHaveBeenCalledExactlyOnceWith(expect.any(type));
			await expect.element(button).toHaveAttribute('aria-expanded', 'false');
		}
	);

	it('runs a consumer onkeyup and onblur alongside its own', async () => {
		const onkeyup = vi.fn();
		const onblur = vi.fn();
		const { button } = await setup({ onkeyup, onblur });
		await userEvent.keyboard('{Tab}');
		// Tab's own keyup lands on the button it focused.
		onkeyup.mockClear();

		await userEvent.keyboard('[Space]');
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await userEvent.tab();

		expect(onkeyup).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent));
		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		await expect.element(button).toHaveAttribute('aria-expanded', 'false');
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { button } = await setup({ onfocus });

		await button.click();

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('Select in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof Select>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(Select, {
			target: form,
			props: { label: 'Fruit', options: fruits, name: 'fruit', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const button = page.getByRole('combobox', { name: 'Fruit' });
		const entries = () => formEntries(form);
		const reset = clickReset;
		const pick = (name: string) => pickOption(button, name);
		return { form, button, onchange, onsubmit, entries, reset, pick, unmount };
	}

	it.each<[string, { description?: string; error?: string }, string, boolean]>([
		[
			'description and error',
			{ description: 'Pick one.', error: 'Choose a fruit.' },
			'Pick one. Choose a fruit.',
			true
		],
		['description only', { description: 'Pick one.' }, 'Pick one.', false],
		['error only', { error: 'Choose a fruit.' }, 'Choose a fruit.', true]
	])('links the %s to the button', async (_, props, description, invalid) => {
		const { button } = await setupInForm(props);

		await expectFieldMessages(button, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="season">In season only.</p>');

		const { button } = await setupInForm({
			description: 'Pick one.',
			error: 'Choose a fruit.',
			'aria-describedby': 'season'
		});

		await expect
			.element(button)
			.toHaveAccessibleDescription('Pick one. Choose a fruit. In season only.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { button } = await setupInForm();

		await expect.element(button).not.toHaveAttribute('aria-describedby');
		await expect.element(button).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, button and error in that order', async () => {
		const { button } = await setupInForm({ description: 'Pick one.', error: 'Choose a fruit.' });
		expectInDocumentOrder(
			page.getByText('Fruit', { exact: true }),
			page.getByText('Pick one.'),
			button,
			page.getByText('Choose a fruit.')
		);
	});

	it('submits the value, not the visible label, under its name', async () => {
		const { entries } = await setupInForm({ value: 'apricot' });

		expect(entries()).toEqual([['fruit', 'apricot']]);
	});

	it('submits the newly selected value', async () => {
		const { entries, pick } = await setupInForm({ value: 'apple' });

		await pick('Blueberry');

		await expect.poll(entries).toEqual([['fruit', 'blueberry']]);
	});

	it('submits an empty string when there is no value', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['fruit', '']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 'apple', disabled: true, required: true });

		expect(entries()).toEqual([]);
	});

	it('blocks submission while required and empty, and tells assistive technology', async () => {
		const { form, button, pick } = await setupInForm({ required: true });
		expect(form.checkValidity()).toBe(false);
		await expect.element(button).toHaveAttribute('aria-required', 'true');

		await pick('Apricot');

		await expect.poll(() => form.checkValidity()).toBe(true);
	});

	it('is not required by default', async () => {
		const { form, button } = await setupInForm();

		expect(form.checkValidity()).toBe(true);
		await expect.element(button).not.toHaveAttribute('aria-required');
	});

	it('does not block submission when disabled, even if required', async () => {
		const { form } = await setupInForm({ required: true, disabled: true });

		expect(form.checkValidity()).toBe(true);
	});

	it('focuses the button and shows the browser’s message when a submit finds nothing selected', async () => {
		const { button, onsubmit } = await setupInForm({ required: true, description: 'Pick one.' });
		const message = requiredMessage();
		await expect.element(button).not.toHaveAttribute('aria-invalid');

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(button).toHaveFocus();
		await expect.element(page.getByText(message)).toBeInTheDocument();
		await expect.element(button).toHaveAccessibleDescription(`Pick one. ${message}`);
		await expect.element(button).toHaveAttribute('aria-invalid', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('clears the browser’s message once an option is selected', async () => {
		const { form, button, pick } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(button).toHaveAttribute('aria-invalid', 'true');

		await pick('Apple');

		await expect.element(button).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByText(requiredMessage())).not.toBeInTheDocument();
	});

	it('clears the browser’s message on reset', async () => {
		const { form, button, reset } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(button).toHaveAttribute('aria-invalid', 'true');

		await reset();

		await expect.element(button).not.toHaveAttribute('aria-invalid');
	});

	// The browser's own message would point at the hidden input; no test can see the bubble itself.
	it('cancels the browser’s own message for the hidden constraint', async () => {
		const { form } = await setupInForm({ required: true });

		await expectInvalidPrevented(form);
	});

	it('shows its error in place of the browser’s message', async () => {
		const { form, button } = await setupInForm({ required: true, error: 'Choose a fruit.' });

		form.checkValidity();

		await expect.element(button).toHaveAccessibleDescription('Choose a fruit.');
	});

	it('leaves focus to an earlier invalid field when a submit is blocked', async () => {
		const { form, button } = await setupInForm({ required: true });
		const earlier = document.createElement('input');
		earlier.required = true;
		earlier.setAttribute('aria-label', 'Name');
		form.prepend(earlier);

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveFocus();
		await expect.element(button).toHaveAttribute('aria-invalid', 'true');
		// Firefox would leave the input's message up once the form is gone, eating later clicks.
		earlier.blur();
	});

	it('focuses only the first of two empty required selects when a submit is blocked', async () => {
		const { form } = await setupInForm({ required: true });
		await render(Select, {
			target: form,
			props: { label: 'Dessert', options: fruits, name: 'dessert', required: true }
		});

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(page.getByRole('combobox', { name: 'Fruit' })).toHaveFocus();
		await expect
			.element(page.getByRole('combobox', { name: 'Dessert' }))
			.toHaveAttribute('aria-invalid', 'true');
	});

	it('passes focus a script gives the required constraint on to the button', async () => {
		const { button } = await setupInForm({ required: true });
		const constraint = hiddenConstraint(button);

		constraint.focus();

		await expect.element(button).toHaveFocus();
	});

	it('keeps the required constraint out of sight, the accessibility tree and the tab order', async () => {
		const { button } = await setupInForm({ required: true });
		const constraint = hiddenConstraint(button);
		expect(getComputedStyle(constraint).opacity).toBe('0');
		await focusByTab(button);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'Reset' })).toHaveFocus();
		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: 'apple', error: 'Choose another fruit.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('does not submit on Enter, which opens the list instead', async () => {
		const { button, onsubmit } = await setupInForm({ value: 'apple' });
		await focusByTab(button);

		await userEvent.keyboard('{Enter}');

		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { button, onchange, entries, reset, pick } = await setupInForm({ value: 'apple' });
		await pick('Blueberry');
		onchange.mockClear();

		await reset();

		await expect.element(button).toHaveTextContent('Apple');
		await expect.poll(entries).toEqual([['fruit', 'apple']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apple');
	});

	it.each([
		['with nothing changed', undefined, true],
		['back to no value', 'Apricot', false]
	])('keeps the required constraint in step after a reset %s', async (_, pickName, valid) => {
		const initial = pickName ? undefined : 'apple';
		const { form, reset, pick } = await setupInForm({ required: true, value: initial });
		if (pickName) await pick(pickName);

		await reset();
		await afterReset();

		expect(form.checkValidity()).toBe(valid);
	});

	it('keeps showing the label after a reset with nothing changed', async () => {
		const { button, onchange, reset } = await setupInForm({ value: 'apple' });

		await reset();
		await afterReset();

		await expect.element(button).toHaveTextContent('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, button, onchange, reset, pick, unmount } = await setupInForm({ value: 'apple' });
		await pick('Blueberry');
		onchange.mockClear();
		const element = button.element();
		await unmount();
		form.append(element);

		await reset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, button, onchange, reset, pick } = await setupInForm({ value: 'apple' });
		await pick('Blueberry');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await reset();
		await afterReset();

		await expect.element(button).toHaveTextContent('Blueberry');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('takes focus and shows the browser’s message when outside the form it names', async () => {
		const { form, onsubmit } = await setupInForm({ value: 'apple' });
		form.id = 'checkout';
		const outside = addToBody('<div></div>') as HTMLElement;
		await render(Select, {
			target: outside,
			props: { label: 'Dessert', options: fruits, form: 'checkout', required: true }
		});
		const dessert = page.getByRole('combobox', { name: 'Dessert' });

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(dessert).toHaveFocus();
		await expect.element(dessert).toHaveAttribute('aria-invalid', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('submits to, and resets with, the form named by form, from outside it', async () => {
		const { form, entries, reset } = await setupInForm();
		form.id = 'checkout';
		const outside = addToBody('<div></div>') as HTMLElement;
		const onchange = vi.fn();
		await render(Select, {
			target: outside,
			props: {
				label: 'Dessert',
				options: fruits,
				name: 'dessert',
				form: 'checkout',
				value: 'apricot',
				required: true,
				onchange
			}
		});
		expect(entries()).toEqual([
			['fruit', ''],
			['dessert', 'apricot']
		]);
		const dessert = page.getByRole('combobox', { name: 'Dessert' });
		await dessert.click();
		await page.getByRole('option', { name: 'Blueberry' }).click();
		onchange.mockClear();

		await reset();

		await expect.element(dessert).toHaveTextContent('Apricot');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});
});

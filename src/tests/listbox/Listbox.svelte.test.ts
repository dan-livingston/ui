import { createRawSnippet, type ComponentProps } from 'svelte';
import { countries } from '../fixtures/countries.js';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Listbox, type ListboxOption, type ListboxProps } from '#lib';
import { background } from '../fixtures/accent.js';
import { textsOf } from '../fixtures/element-texts.js';
import { addToBody } from '../fixtures/add-to-body.js';
import {
	hoverClippedOption,
	hoverOption,
	scrollUnderPointerSettled
} from '../fixtures/option-pointer.js';
import { rightToLeftPage } from '../fixtures/direction.js';
import { expectFieldFrame, expectFieldLayout } from '../fixtures/field.js';
import { focusByTab } from '../fixtures/focus.js';
import { hoverOutside } from '../fixtures/hover.js';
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
import { keyDefaultAllowed } from '../fixtures/key-default.js';
import { manyOptions } from '../fixtures/many-options.js';
import { expectScrolledIntoView, rect } from '../fixtures/rect.js';
import { scrolledPage } from '../fixtures/scroll.js';
import { forceColors, systemColors } from '../fixtures/system-colors.js';
import { expectOptionLook, overrideToken } from '../fixtures/tokens.js';
import { typeaheadPause } from '../fixtures/wait.js';

async function setup(props: Partial<ComponentProps<typeof Listbox>> = {}) {
	const onchange = vi.fn();
	const result = await render(Listbox, { label: 'Fruit', options: fruits, onchange, ...props });
	const listbox = page.getByRole('listbox', { name: 'Fruit' });
	return { ...result, listbox, onchange };
}

/** A listbox with focus, reached by Tab as a keyboard user would. */
async function setupFocused(props: Partial<ComponentProps<typeof Listbox>> = {}) {
	const result = await setup(props);
	await focusByTab(result.listbox);
	return result;
}

const option = (name: string) => page.getByRole('option', { name, exact: true });

/** Asserts the option named `name` is the one focus is on, through aria-activedescendant. */
const focusedOn = async (name: string) =>
	expect
		.element(page.getByRole('listbox'))
		.toHaveAttribute('aria-activedescendant', option(name).element().id);

/** The names of the options drawn highlighted, which only the highlight gives a background. */
const highlightedNames = () =>
	textsOf(
		page
			.getByRole('option')
			.elements()
			.filter((each) => background(each) !== 'rgba(0, 0, 0, 0)')
	);

/** The names of the selected options, in order. */
const selectedNames = () =>
	page
		.getByRole('option', { selected: true })
		.all()
		.map((each) => each.element().textContent.trim());

/** Fruits with a fifth, enabled one after the disabled banana, for ranges that span it. */
const moreFruits: ListboxOption[] = [...fruits, { value: 'cherry', label: 'Cherry' }];

describe('Listbox', () => {
	it('lays out and frames its control as every field does, whatever a consumer passes', async () => {
		// A consumer's attribute can't take the frame away.
		const { listbox } = await setup({ 'data-ui-field-input': null });

		expectFieldLayout(listbox.element().closest('.listbox')!);
		expectFieldFrame(listbox.element());
	});

	it('pads, rounds and fades its options as every listbox does', async () => {
		await setup();

		expectOptionLook(
			page.getByRole('option', { name: 'Apple' }).element(),
			page.getByRole('option', { name: 'Banana' }).element()
		);
	});

	it('shows its options in a listbox named by its label, marking which are selected', async () => {
		const { listbox } = await setup({ value: ['apricot'] });

		await expect.element(listbox).toBeVisible();
		await expect.element(listbox).not.toHaveAttribute('aria-multiselectable');
		await expect.element(option('Apricot')).toHaveAttribute('aria-selected', 'true');
		await expect.element(option('Apple')).toHaveAttribute('aria-selected', 'false');
		expect(selectedNames()).toEqual(['Apricot']);
	});

	it('selects only the first option a single listbox’s value names', async () => {
		await setup({ value: ['blueberry', 'apple'] });

		expect(selectedNames()).toEqual(['Apple']);
	});

	it('marks a multiple listbox multiselectable, selecting every option its value names', async () => {
		const { listbox } = await setup({ multiple: true, value: ['blueberry', 'apple'] });

		await expect.element(listbox).toHaveAttribute('aria-multiselectable', 'true');
		expect(selectedNames()).toEqual(['Apple', 'Blueberry']);
	});

	it('marks disabled options', async () => {
		await setup();

		await expect.element(option('Banana')).toHaveAttribute('aria-disabled', 'true');
		await expect.element(option('Apple')).not.toHaveAttribute('aria-disabled');
	});

	it('shows a check beside selected options only', async () => {
		await setup({ multiple: true, value: ['apple', 'blueberry'] });
		const checkShown = (name: string) =>
			getComputedStyle(option(name).element().querySelector('svg')!).visibility === 'visible';

		expect(['Apple', 'Apricot', 'Blueberry'].map(checkShown)).toEqual([true, false, true]);
		expect(option('Apple').element().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
	});

	it('shows a value set by the parent', async () => {
		const { rerender } = await setup({ value: ['apple'] });

		await rerender({ value: ['blueberry'] });

		expect(selectedNames()).toEqual(['Blueberry']);
	});

	it('writes the selected values back through bind:value', async () => {
		let value: string[] | undefined = ['apple'];
		await render(Listbox, {
			label: 'Fruit',
			options: fruits,
			multiple: true,
			get value() {
				return value;
			},
			set value(next) {
				value = next;
			}
		});

		await option('Blueberry').click();

		expect(value).toEqual(['apple', 'blueberry']);
	});

	it('renders options with the option snippet, keeping their check', async () => {
		const optionSnippet = createRawSnippet((item: () => ListboxOption) => ({
			render: () => `<strong>${item().label}!</strong>`
		}));
		await setup({ option: optionSnippet, value: ['apple'] });

		await expect.element(option('Apple!')).toContainHTML('<strong>Apple!</strong>');
		expect(option('Apple!').element().querySelector('svg')).not.toBeNull();
	});

	describe('focus', () => {
		it('is one tab stop, focusing the selected option', async () => {
			const { listbox } = await setupFocused({ value: ['blueberry'] });

			await focusedOn('Blueberry');
			addToBody('<button type="button">After</button>');
			await userEvent.tab();
			await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
			await expect.element(listbox).not.toHaveAttribute('aria-activedescendant');
		});

		it.each([
			['nothing is selected', []],
			['only a disabled option is selected', ['banana']]
		])('focuses the first enabled option when %s', async (_, value) => {
			const options = [{ value: 'cherry', label: 'Cherry', disabled: true }, ...fruits];
			await setupFocused({ options, value });

			await focusedOn('Apple');
		});

		it('focuses the first selected option of a multiple listbox', async () => {
			await setupFocused({ multiple: true, value: ['blueberry', 'apricot'] });

			await focusedOn('Apricot');
		});

		it('focuses nothing when every option is disabled, and ignores keys', async () => {
			const options = fruits.map((fruit) => ({ ...fruit, disabled: true }));
			const { listbox, onchange } = await setupFocused({ options });

			await userEvent.keyboard('{ArrowDown}[Space]a');

			await expect.element(listbox).not.toHaveAttribute('aria-activedescendant');
			expect(onchange).not.toHaveBeenCalled();
		});

		it.each([
			['single', false],
			['multiple', true]
		])(
			'carries on from the first option when a %s listbox’s options shrink under focus',
			async (_, multiple) => {
				const { rerender } = await setupFocused({ multiple, options: manyOptions(10) });
				await userEvent.keyboard('{End}');
				await focusedOn('Option 9');

				await rerender({ options: manyOptions(3) });
				await userEvent.keyboard('{ArrowDown}');

				await focusedOn('Option 1');
			}
		);

		it('highlights the focused option, and only while the list has focus', async () => {
			const { listbox } = await setup();
			addToBody('<button type="button">After</button>');
			const background = () => getComputedStyle(option('Apple').element()).backgroundColor;
			const unfocused = background();

			await focusByTab(listbox);
			await focusedOn('Apple');
			expect(background()).not.toBe(unfocused);

			await userEvent.tab();
			await expect.element(listbox).not.toHaveAttribute('aria-activedescendant');
			expect(background()).toBe(unfocused);
		});

		it('moves the highlight to the option under the pointer, but not a disabled one, for the keys to move on from', async () => {
			const { onchange } = await setupFocused();

			await hoverOption(option('Blueberry'));
			await focusedOn('Blueberry');
			expect(highlightedNames()).toEqual(['Blueberry']);
			await hoverOption(option('Banana'));
			await focusedOn('Blueberry');
			// Selection follows the keys' focus, not the pointer's.
			expect(selectedNames()).toEqual([]);
			expect(onchange).not.toHaveBeenCalled();

			await userEvent.keyboard('{ArrowUp}');
			await focusedOn('Apricot');
		});

		it('selects the option the pointer focused with Space', async () => {
			const { onchange } = await setupFocused();
			await hoverOption(option('Blueberry'));
			await focusedOn('Blueberry');

			await userEvent.keyboard('[Space]');

			expect(selectedNames()).toEqual(['Blueberry']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['blueberry']);
		});

		it('keeps the highlight where the pointer leaves it while the list has focus', async () => {
			await setupFocused();
			await hoverOption(option('Blueberry'));

			await hoverOutside();

			await focusedOn('Blueberry');
		});

		it('highlights the option under the pointer without focus, until the pointer leaves', async () => {
			const { listbox } = await setup();

			await hoverOption(option('Apricot'));
			await expect.poll(highlightedNames).toEqual(['Apricot']);
			await expect.element(listbox).not.toHaveFocus();
			// Nothing has focus to announce.
			await expect.element(listbox).not.toHaveAttribute('aria-activedescendant');

			await hoverOutside();
			await expect.poll(highlightedNames).toEqual([]);
		});

		it('lets the highlight go with the pointer once the list has lost focus', async () => {
			await setupFocused();
			addToBody('<button type="button">After</button>');
			await userEvent.tab();

			await hoverOption(option('Apricot'));
			await expect.poll(highlightedNames).toEqual(['Apricot']);
			await hoverOutside();

			await expect.poll(highlightedNames).toEqual([]);
		});

		it('does not scroll an option the pointer highlights into view', async () => {
			// A height no whole number of options fills, so one option is cut off at the bottom.
			const { listbox } = await setup({
				options: manyOptions(50),
				style: '--listbox-max-block-size: 10.3rem'
			});

			const clipped = await hoverClippedOption(listbox);

			await expect.poll(highlightedNames).toEqual([clipped.textContent.trim()]);
			expect(listbox.element().scrollTop).toBe(0);
		});

		it('keeps the highlight the keys move while the list scrolls under a resting pointer', async () => {
			await setupFocused({ options: manyOptions(50) });
			await hoverOption(option('Option 2'));

			await userEvent.keyboard('{End}');
			await scrollUnderPointerSettled();

			await focusedOn('Option 49');
		});

		it('scrolls the option a key focuses after the pointer into view', async () => {
			const { listbox } = await setupFocused({
				options: manyOptions(50),
				style: '--listbox-max-block-size: 10.3rem'
			});
			const clipped = await hoverClippedOption(listbox);
			const next = clipped.nextElementSibling as HTMLElement;

			await userEvent.keyboard('{ArrowDown}');

			await expect.element(listbox).toHaveAttribute('aria-activedescendant', next.id);
			expectScrolledIntoView(next, listbox.element());
		});

		it('scrolls to a selected option far down the list as it takes focus after a hover', async () => {
			const { listbox } = await setup({ options: manyOptions(50), value: ['40'] });
			await hoverOption(option('Option 1'));

			await focusByTab(listbox);

			await focusedOn('Option 40');
			expectScrolledIntoView(option('Option 40').element(), listbox.element());
		});

		it('draws a focus ring around the list', async () => {
			const { listbox } = await setupFocused();

			expect(getComputedStyle(listbox.element()).outlineStyle).toBe('solid');
		});

		it('scrolls the focused option into view', async () => {
			const { listbox } = await setupFocused({ options: manyOptions(50) });

			await userEvent.keyboard('{End}');

			expectScrolledIntoView(option('Option 49').element(), listbox.element());
		});

		it('scrolls to a selected option far down the list as it takes focus', async () => {
			const { listbox } = await setupFocused({ options: manyOptions(50), value: ['40'] });

			expectScrolledIntoView(option('Option 40').element(), listbox.element());
		});

		it('keeps the page from scrolling on the keys it handles', async () => {
			// A list too short to scroll itself, so the keys would scroll the page, placed to stay on
			// screen once the page scrolls, so scrolling the focused option into view leaves it be.
			const target = addToBody('<div style="padding: 300px"></div>') as HTMLElement;
			await render(Listbox, { target, props: { label: 'Fruit', options: fruits, multiple: true } });
			const position = scrolledPage();
			await focusByTab(page.getByRole('listbox', { name: 'Fruit' }));
			const before = position();

			await userEvent.keyboard('{PageDown}{End}{Home}{ArrowDown}{ArrowUp}[Space][Space]');

			expect(position()).toEqual(before);
		});

		// Space would scroll the page, but no layout here shows it, so the test checks the default.
		it('keeps Space from reaching the browser', async () => {
			await setupFocused({ multiple: true });
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('[Space]');

			expect(allowed()).toBe(false);
		});

		// Alt+Down scrolls the page in Chromium only, and Control+Down in Firefox only, so the test
		// checks the default rather than the scroll.
		it.each([
			['Alt+ArrowDown', '{Alt>}{ArrowDown}{/Alt}'],
			['Control+ArrowDown', '{Control>}{ArrowDown}{/Control}'],
			['Enter', '{Enter}']
		])('leaves %s to the browser', async (_, keys) => {
			const { onchange } = await setupFocused();
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard(keys);

			expect(allowed()).toBe(true);
			await focusedOn('Apple');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('leaves Control+A in a single listbox to the browser, which selects the page’s text', async () => {
			const { onchange } = await setupFocused();
			window.getSelection()?.removeAllRanges();

			await userEvent.keyboard('{Control>}a{/Control}');

			expect(window.getSelection()?.toString()).toContain('Apricot');
			await focusedOn('Apple');
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('single selection', () => {
		it('moves focus and selection together with the arrow keys, skipping disabled options, without wrapping', async () => {
			const { onchange } = await setupFocused({ value: ['apple'] });

			await userEvent.keyboard('{ArrowDown}');
			await focusedOn('Apricot');
			expect(selectedNames()).toEqual(['Apricot']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['apricot']);

			await userEvent.keyboard('{ArrowDown}');
			await focusedOn('Blueberry');
			expect(selectedNames()).toEqual(['Blueberry']);

			await userEvent.keyboard('{ArrowDown}');
			await focusedOn('Blueberry');

			await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
			await focusedOn('Apple');
			expect(selectedNames()).toEqual(['Apple']);
		});

		it('moves to the first and last enabled options with Home and End', async () => {
			const options = [...fruits, { value: 'cherry', label: 'Cherry', disabled: true }];
			await setupFocused({ options, value: ['apricot'] });

			await userEvent.keyboard('{End}');
			await focusedOn('Blueberry');
			expect(selectedNames()).toEqual(['Blueberry']);

			await userEvent.keyboard('{Home}');
			await focusedOn('Apple');
			expect(selectedNames()).toEqual(['Apple']);
		});

		it('moves ten options with Page Down and Page Up', async () => {
			await setupFocused({ options: manyOptions(30) });

			await userEvent.keyboard('{PageDown}');
			await focusedOn('Option 10');
			expect(selectedNames()).toEqual(['Option 10']);

			await userEvent.keyboard('{PageUp}');
			await focusedOn('Option 0');
		});

		it('selects the focused option with Space when nothing is selected', async () => {
			const { onchange } = await setupFocused();
			expect(selectedNames()).toEqual([]);

			await userEvent.keyboard('[Space]');

			expect(selectedNames()).toEqual(['Apple']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple']);
		});

		it('keeps its one selection on Space and Shift with the arrows', async () => {
			const { onchange } = await setupFocused({ value: ['apple'] });

			await userEvent.keyboard('[Space]{Shift>}{ArrowDown}{/Shift}[Space]');

			expect(selectedNames()).toEqual(['Apricot']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['apricot']);
		});

		it('selects a clicked option alone, and takes focus on it', async () => {
			const { listbox, onchange } = await setup({ value: ['apple'] });

			await option('Blueberry').click();

			await expect.element(listbox).toHaveFocus();
			await focusedOn('Blueberry');
			expect(selectedNames()).toEqual(['Blueberry']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['blueberry']);
		});

		it('selects a clicked option while the selected one is far down the list', async () => {
			const { onchange } = await setup({ options: manyOptions(50), value: ['40'] });

			await option('Option 2').click();

			expect(selectedNames()).toEqual(['Option 2']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['2']);
		});

		it('does not fire onchange when reselecting the current value', async () => {
			const { onchange } = await setup({ value: ['apple'] });

			await option('Apple').click();
			await userEvent.keyboard('[Space]{Home}');

			expect(onchange).not.toHaveBeenCalled();
		});

		it('moves focus and selection to the option a typed character starts', async () => {
			const { onchange } = await setupFocused({ value: ['apple'] });

			await userEvent.keyboard('b');

			await focusedOn('Blueberry');
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['blueberry']);
		});
	});

	describe('multiple selection', () => {
		it('moves focus without changing the selection with the arrow keys, Home and End', async () => {
			const { onchange } = await setupFocused({ multiple: true, value: ['apple'] });

			await userEvent.keyboard('{ArrowDown}');
			await focusedOn('Apricot');
			await userEvent.keyboard('{End}');
			await focusedOn('Blueberry');
			await userEvent.keyboard('{Home}');
			await focusedOn('Apple');

			expect(selectedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('toggles the focused option with Space', async () => {
			const { onchange } = await setupFocused({ multiple: true, value: ['apple'] });

			await userEvent.keyboard('{ArrowDown}[Space]');
			expect(selectedNames()).toEqual(['Apple', 'Apricot']);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple', 'apricot']);

			await userEvent.keyboard('[Space]');
			expect(selectedNames()).toEqual(['Apple']);
			expect(onchange).toHaveBeenLastCalledWith(['apple']);
		});

		it('toggles a clicked option, keeping the others, and takes focus on it', async () => {
			const { listbox, onchange } = await setup({ multiple: true, value: ['apple'] });

			await option('Blueberry').click();
			await expect.element(listbox).toHaveFocus();
			await focusedOn('Blueberry');
			expect(selectedNames()).toEqual(['Apple', 'Blueberry']);

			await option('Apple').click();
			expect(selectedNames()).toEqual(['Blueberry']);
			expect(onchange).toHaveBeenLastCalledWith(['blueberry']);
		});

		it('moves focus and toggles the option it reaches with Shift and the arrows', async () => {
			await setupFocused({ multiple: true, options: moreFruits, value: ['blueberry'] });
			await userEvent.keyboard('{Home}');

			await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
			await focusedOn('Apricot');
			expect(selectedNames()).toEqual(['Apricot', 'Blueberry']);

			await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
			await focusedOn('Cherry');
			expect(selectedNames()).toEqual(['Apricot', 'Cherry']);

			await userEvent.keyboard('{Shift>}{ArrowUp}{ArrowUp}{/Shift}');
			await focusedOn('Apricot');
			expect(selectedNames()).toEqual(['Blueberry', 'Cherry']);
		});

		it('only moves focus with Shift and Home, End, Page Down or Page Up', async () => {
			const { onchange } = await setupFocused({ multiple: true, options: moreFruits });

			await userEvent.keyboard('{Shift>}{End}{/Shift}');
			await focusedOn('Cherry');
			await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
			await focusedOn('Apple');
			await userEvent.keyboard('{Shift>}{PageDown}{Home}{/Shift}');
			await focusedOn('Apple');

			expect(selectedNames()).toEqual([]);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('toggles nothing with Shift and an arrow at the end of the list', async () => {
			const { onchange } = await setupFocused({ multiple: true, value: ['apple'] });

			await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');

			await focusedOn('Apple');
			expect(onchange).not.toHaveBeenCalled();
		});

		it('selects from the option last selected to the focused one with Shift+Space, skipping disabled ones', async () => {
			const { onchange } = await setupFocused({ multiple: true, options: moreFruits });

			await userEvent.keyboard('{ArrowDown}[Space]{End}{Shift>}[Space]{/Shift}');

			await focusedOn('Cherry');
			expect(selectedNames()).toEqual(['Apricot', 'Blueberry', 'Cherry']);
			expect(onchange).toHaveBeenLastCalledWith(['apricot', 'blueberry', 'cherry']);
		});

		it('selects only the focused option with Shift+Space when none was selected before', async () => {
			await setupFocused({ multiple: true, options: moreFruits });

			await userEvent.keyboard('{ArrowDown}{Shift>}[Space]{/Shift}');

			expect(selectedNames()).toEqual(['Apricot']);
		});

		it('selects on from the option last selected, not one since unselected, with Shift+Space', async () => {
			await setupFocused({ multiple: true, options: moreFruits, value: ['cherry'] });

			await userEvent.keyboard('{Home}[Space]{End}[Space]{ArrowUp}{Shift>}[Space]{/Shift}');

			expect(selectedNames()).toEqual(['Apple', 'Apricot', 'Blueberry']);
		});

		it('selects on from the end of the last range with Shift+Space', async () => {
			await setupFocused({ multiple: true, options: moreFruits });

			await userEvent.keyboard('[Space]{ArrowDown}{Shift>}[Space]{/Shift}{Home}[Space]');
			expect(selectedNames()).toEqual(['Apricot']);
			await userEvent.keyboard('{End}{Shift>}[Space]{/Shift}');

			expect(selectedNames()).toEqual(['Apricot', 'Blueberry', 'Cherry']);
		});

		it('selects on from where Control+Shift+End took focus with Shift+Space', async () => {
			await setupFocused({ multiple: true, options: moreFruits, value: ['apricot'] });

			await userEvent.keyboard(
				'{Control>}{Shift>}{End}{/Shift}{/Control}[Space]{ArrowUp}[Space]{Shift>}[Space]{/Shift}'
			);

			expect(selectedNames()).toEqual(['Apricot', 'Blueberry', 'Cherry']);
		});

		it('selects on from a clicked option with Shift+Space', async () => {
			await setup({ multiple: true, options: moreFruits });

			await option('Blueberry').click();
			await userEvent.keyboard('{End}{Shift>}[Space]{/Shift}');

			expect(selectedNames()).toEqual(['Blueberry', 'Cherry']);
		});

		it.each([
			['Control', 'Home', 'Apple', ['Apple', 'Apricot', 'Blueberry']],
			['Control', 'End', 'Cherry', ['Blueberry', 'Cherry']],
			['Meta', 'End', 'Cherry', ['Blueberry', 'Cherry']]
		])(
			'selects from the focused option with %s+Shift+%s, moving focus there',
			async (modifier, key, focused, selected) => {
				await setupFocused({ multiple: true, options: moreFruits, value: ['blueberry'] });

				await userEvent.keyboard(`{${modifier}>}{Shift>}{${key}}{/Shift}{/${modifier}}`);

				await focusedOn(focused);
				expect(selectedNames()).toEqual(selected);
			}
		);

		it.each(['Control', 'Meta'])(
			'selects every enabled option with %s+A, and unselects them once all are',
			async (modifier) => {
				const options = [...moreFruits.slice(0, 2), { ...moreFruits[3], disabled: true }];
				const { onchange } = await setupFocused({
					multiple: true,
					options,
					value: ['apricot', 'blueberry']
				});

				await userEvent.keyboard(`{${modifier}>}a{/${modifier}}`);
				expect(selectedNames()).toEqual(['Apple', 'Apricot', 'Blueberry']);
				expect(onchange).toHaveBeenCalledExactlyOnceWith(['apple', 'apricot', 'blueberry']);

				await userEvent.keyboard(`{${modifier}>}a{/${modifier}}`);
				expect(selectedNames()).toEqual(['Blueberry']);
				expect(onchange).toHaveBeenLastCalledWith(['blueberry']);
			}
		);

		// With Caps Lock on, the key arrives as "A" without Shift.
		it('selects every enabled option with Control+A while Caps Lock is on', async () => {
			await setupFocused({ multiple: true });

			await userEvent.keyboard('{Control>}A{/Control}');

			expect(selectedNames()).toEqual(['Apple', 'Apricot', 'Blueberry']);
		});

		it('leaves Control+Shift+A to the browser', async () => {
			const { onchange } = await setupFocused({ multiple: true, value: ['apple'] });
			const allowed = keyDefaultAllowed();

			await userEvent.keyboard('{Control>}{Shift>}a{/Shift}{/Control}');

			expect(allowed()).toBe(true);
			expect(selectedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('moves focus, not the selection, to the option a typed character starts', async () => {
			const { onchange } = await setupFocused({ multiple: true, value: ['apple'] });

			await userEvent.keyboard('b');

			await focusedOn('Blueberry');
			expect(selectedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('typeahead', () => {
		it('cycles through the options a repeated character starts, skipping disabled ones', async () => {
			await setupFocused({ multiple: true });

			await userEvent.keyboard('a');
			await focusedOn('Apricot');
			await userEvent.keyboard('a');
			await focusedOn('Apple');
			await typeaheadPause();
			await userEvent.keyboard('b');
			await focusedOn('Blueberry');
		});

		it('matches several characters typed in quick succession', async () => {
			const berries = [
				{ value: 'banana', label: 'Banana' },
				{ value: 'blackberry', label: 'Blackberry' },
				{ value: 'blueberry', label: 'Blueberry' }
			];
			await setupFocused({ multiple: true, options: berries });

			// "u" alone matches nothing, so only "blu" as one search reaches Blueberry.
			await commands.typeSlowly('blu', 100);

			await focusedOn('Blueberry');
		});

		// Under a full run's load, keys can land further apart than the pause. Space that toggles fails
		// every try.
		it('takes Space as part of a query being typed, not as a toggle', { retry: 2 }, async () => {
			const options = countries;
			const { onchange } = await setup({ multiple: true, options, label: 'Country' });
			await focusByTab(page.getByRole('listbox', { name: 'Country' }));

			await commands.typeSlowly('south s', 0);

			await focusedOn('South Sudan');
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('disabled', () => {
		it('is out of the tab order and tells assistive technology', async () => {
			const { listbox } = await setup({ disabled: true });
			addToBody('<button type="button">After</button>');

			await focusByTab(page.getByRole('button', { name: 'After' }));

			await expect.element(listbox).toHaveAttribute('aria-disabled', 'true');
			await expect.element(listbox).not.toHaveAttribute('tabindex');
		});

		it('ignores clicks on its options', async () => {
			const { listbox, onchange } = await setup({ disabled: true, value: ['apple'] });

			// Playwright waits for an option of a disabled listbox to be enabled before clicking.
			await option('Blueberry').click({ force: true });

			await expect.element(listbox).not.toHaveFocus();
			expect(selectedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('highlights nothing under the pointer', async () => {
			await setup({ disabled: true });

			await hoverOption(option('Apricot'));

			expect(highlightedNames()).toEqual([]);
		});

		it('ignores clicks on a disabled option', async () => {
			const { onchange } = await setup({ multiple: true });

			// Playwright waits for a disabled option to be enabled before clicking.
			await option('Banana').click({ force: true });

			expect(selectedNames()).toEqual([]);
			expect(onchange).not.toHaveBeenCalled();
		});

		it('fades out, as do disabled options of an enabled listbox', async () => {
			overrideToken('--ui-opacity-disabled', '0.3');
			const { listbox } = await setup({ disabled: true, label: 'Fruit' });
			await render(Listbox, { label: 'Dessert', options: fruits });

			expect(getComputedStyle(listbox.element()).opacity).toBe('0.3');
			const dessert = page.getByRole('listbox', { name: 'Dessert' });
			const banana = dessert.getByRole('option', { name: 'Banana' }).element();
			expect(getComputedStyle(banana).opacity).toBe('0.3');
			expect(getComputedStyle(dessert.element()).opacity).toBe('1');
		});

		it('ignores keys that reach it, as one disabled while focused', async () => {
			const { listbox, onchange, rerender } = await setupFocused({ value: ['apple'] });
			await rerender({ disabled: true });

			// Whether a list that loses its tabindex keeps focus differs between engines.
			listbox
				.element()
				.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

			expect(selectedNames()).toEqual(['Apple']);
			expect(onchange).not.toHaveBeenCalled();
		});
	});

	describe('styles', () => {
		it('pads the list with --ui-space-1, closer than a text field', async () => {
			const { listbox } = await setup();
			overrideToken('--ui-space-1', '5px');

			const style = getComputedStyle(listbox.element());
			expect([style.paddingBlockStart, style.paddingInlineStart, style.paddingInlineEnd]).toEqual([
				'5px',
				'5px',
				'5px'
			]);
		});

		it('draws the border with --ui-color-danger given an error', async () => {
			const { listbox } = await setup({ error: 'Choose a fruit.' });
			const border = () => getComputedStyle(listbox.element()).borderTopColor;
			expect(border()).toBe('oklch(0.52 0.2 27)');

			overrideToken('--ui-color-danger', 'oklch(50% 0.2 140)');

			expect(border()).toBe('oklch(0.5 0.2 140)');
		});

		it('takes the dark token values in a dark color-scheme subtree', async () => {
			const { container, listbox } = await setup({ error: 'Choose a fruit.' });
			const border = () => getComputedStyle(listbox.element()).borderTopColor;

			container.style.colorScheme = 'dark';

			expect(border()).toBe('oklch(0.72 0.16 27)');
		});

		it('styles itself with the design tokens, which consumers can override', async () => {
			const { listbox } = await setup();
			const radius = () => getComputedStyle(listbox.element()).borderTopLeftRadius;
			expect(radius()).toBe('6px');

			overrideToken('--ui-radius-md', '12px');

			expect(radius()).toBe('12px');
		});

		it('caps the list at --ui-listbox-max-block-size, scrolling the rest', async () => {
			const { listbox } = await setup({ options: manyOptions(50) });
			overrideToken('--ui-listbox-max-block-size', '5rem');

			expect(rect(listbox.element()).height).toBeCloseTo(80, 0);
			expect(listbox.element().scrollHeight).toBeGreaterThan(80);
		});

		it('caps the list at --listbox-max-block-size', async () => {
			const { listbox } = await setup({
				options: manyOptions(50),
				style: '--listbox-max-block-size: 5rem'
			});

			expect(rect(listbox.element()).height).toBeCloseTo(80, 0);
		});

		it('marks the focused option with the system highlight colors in forced colors mode', async () => {
			await forceColors();
			await setupFocused();
			await focusedOn('Apple');

			const highlight = systemColors('Highlight', 'HighlightText');
			const style = getComputedStyle(option('Apple').element());
			expect([style.backgroundColor, style.color]).toEqual(highlight);
			expect(getComputedStyle(option('Apricot').element()).backgroundColor).not.toBe(highlight[0]);
		});

		it('keeps the check on selected options in forced colors mode', async () => {
			await forceColors();
			await setup({ value: ['apple'] });

			const check = option('Apple').element().querySelector('svg')!;
			expect(getComputedStyle(check).visibility).toBe('visible');
			// The check is drawn in currentColor, so it follows whatever the engine forces the text to.
			// WebKit's emulation switches the media query without forcing author colors, so the test
			// compares with the option's own color rather than CanvasText.
			expect(getComputedStyle(check).stroke).toBe(
				getComputedStyle(option('Apple').element()).color
			);
		});

		it('mirrors its layout in right-to-left text', async () => {
			rightToLeftPage();
			await setup({ value: ['apple'] });

			const apple = option('Apple').element();
			const check = rect(apple.querySelector('svg')!);
			const text = rect(apple.querySelector('.content')!);
			expect(check.left).toBeGreaterThan(text.left);
			expect(rect(apple).right - check.right).toBeLessThan(check.left - rect(apple).left);
		});
	});
});

describe('Listbox attributes', () => {
	const list = () => page.getByRole('listbox', { name: 'Fruit' }).element();
	const root = () => list().closest('.listbox');
	const hiddenInputs = () => [...root()!.querySelectorAll('input')];

	it('puts class and style on the root, alongside its own class', async () => {
		const { listbox } = await setup({ class: ['wide', { hidden: false }], style: 'width: 30rem' });

		expect(root()).toContainElement(listbox.element());
		expect(root()).toHaveClass('listbox', 'wide');
		expect(root()).not.toHaveClass('hidden');
		expect(getComputedStyle(root()!).width).toBe('480px');
		await expect.element(listbox).not.toHaveClass('wide');
		await expect.element(listbox).not.toHaveAttribute('style');
	});

	it('lets a consumer class override its styles', async () => {
		addToBody('<style>.block { display: block; min-width: 0 }</style>');
		await setup({ class: 'block' });

		expect(getComputedStyle(root()!).display).toBe('block');
		expect(getComputedStyle(root()!).minWidth).toBe('0px');
	});

	it('passes other attributes to the list only', async () => {
		const { listbox } = await setup({
			name: 'fruit',
			required: true,
			'data-testid': 'fruit',
			title: 'Pick fruit'
		});

		await expect.element(listbox).toHaveAttribute('data-testid', 'fruit');
		await expect.element(listbox).toHaveAttribute('title', 'Pick fruit');
		expect(root()).not.toHaveAttribute('data-testid');
		for (const input of hiddenInputs()) expect(input).not.toHaveAttribute('data-testid');
	});

	it('binds ref to the list', async () => {
		let ref: HTMLUListElement | null | undefined;
		await render(Listbox, {
			label: 'Fruit',
			options: fruits,
			get ref() {
				return ref;
			},
			set ref(element) {
				ref = element;
			}
		});

		expect(ref).toBe(list());
	});

	it('keeps the attributes it owns', async () => {
		const owned: Partial<ListboxProps>[] = [
			// @ts-expect-error `role` is owned.
			{ role: 'list' },
			// @ts-expect-error `tabindex` is owned.
			{ tabindex: -1 },
			// @ts-expect-error `aria-multiselectable` is owned.
			{ 'aria-multiselectable': 'true' },
			// @ts-expect-error `aria-activedescendant` is owned.
			{ 'aria-activedescendant': 'elsewhere' },
			// @ts-expect-error `aria-disabled` is owned.
			{ 'aria-disabled': 'true' },
			// @ts-expect-error `aria-invalid` is owned.
			{ 'aria-invalid': 'true' },
			// @ts-expect-error `aria-required` is owned.
			{ 'aria-required': 'true' }
		];
		const { listbox } = await setup(Object.assign({}, ...owned) as Partial<ListboxProps>);

		await expect.element(listbox).toHaveAttribute('role', 'listbox');
		await expect.element(listbox).toHaveAttribute('tabindex', '0');
		for (const name of [
			'aria-multiselectable',
			'aria-activedescendant',
			'aria-disabled',
			'aria-invalid',
			'aria-required'
		]) {
			await expect.element(listbox).not.toHaveAttribute(name);
		}
	});

	it('uses a consumer id for the list, keeping its label', async () => {
		const { listbox } = await setup({ id: 'favourite-fruit' });

		await expect.element(listbox).toHaveAttribute('id', 'favourite-fruit');
		await expect.element(listbox).toHaveAccessibleName('Fruit');
	});

	it('adds a consumer aria-labelledby after its label', async () => {
		addToBody('<span id="season">in season</span>');
		await setup({ 'aria-labelledby': 'season' });

		await expect
			.element(page.getByRole('listbox', { name: 'Fruit in season' }))
			.toBeInTheDocument();
	});

	it('runs a consumer onkeydown, onfocus and onblur alongside its own', async () => {
		const onkeydown = vi.fn();
		const onfocus = vi.fn();
		const onblur = vi.fn();
		const { listbox } = await setupFocused({ onkeydown, onfocus, onblur });
		await focusedOn('Apple');

		await userEvent.keyboard('{ArrowDown}');
		await focusedOn('Apricot');
		await userEvent.tab();

		expect(onkeydown).toHaveBeenCalledWith(expect.objectContaining({ key: 'ArrowDown' }));
		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		await expect.element(listbox).not.toHaveAttribute('aria-activedescendant');
	});

	it('runs a consumer onpointerleave alongside its own', async () => {
		const onpointerleave = vi.fn();
		// Off the list, or the hover's move from the corner would leave it first.
		await hoverOutside();
		await setup({ onpointerleave });
		await hoverOption(option('Apricot'));
		await expect.poll(highlightedNames).toEqual(['Apricot']);

		await hoverOutside();

		expect(onpointerleave).toHaveBeenCalledExactlyOnceWith(expect.any(PointerEvent));
		await expect.poll(highlightedNames).toEqual([]);
	});

	it('skips its own key handling when a consumer onkeydown prevents the default', async () => {
		const onkeydown = vi.fn((event: KeyboardEvent) => {
			if (event.key === 'ArrowDown') event.preventDefault();
		});
		const { onchange } = await setupFocused({ onkeydown, value: ['apple'] });

		await userEvent.keyboard('{ArrowDown}');

		expect(onkeydown).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ key: 'ArrowDown' })
		);
		await focusedOn('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('passes through handlers it does not use', async () => {
		const onclick = vi.fn();
		await setup({ onclick });

		await option('Apricot').click();

		expect(onclick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent));
		expect(selectedNames()).toEqual(['Apricot']);
	});
});

describe('Listbox in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof Listbox>> = {}) {
		const { form, onsubmit } = formOnPage();
		const onchange = vi.fn();
		const { unmount } = await render(Listbox, {
			target: form,
			props: { label: 'Fruit', options: fruits, name: 'fruit', onchange, ...props }
		});
		addFormButtons(form, 'reset', 'submit');
		const listbox = page.getByRole('listbox', { name: 'Fruit' });
		const entries = () => formEntries(form);
		return { form, listbox, onchange, onsubmit, entries, reset: clickReset, unmount };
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
	])('links the %s to the list', async (_, props, description, invalid) => {
		const { listbox } = await setupInForm(props);

		await expectFieldMessages(listbox, props, description, invalid);
	});

	it('adds a consumer aria-describedby after the description and error', async () => {
		addToBody('<p id="season">In season only.</p>');

		const { listbox } = await setupInForm({
			description: 'Pick one.',
			error: 'Choose a fruit.',
			'aria-describedby': 'season'
		});

		await expect
			.element(listbox)
			.toHaveAccessibleDescription('Pick one. Choose a fruit. In season only.');
	});

	it('renders no description or error, and is neither described nor invalid, without them', async () => {
		const { listbox } = await setupInForm();

		await expect.element(listbox).not.toHaveAttribute('aria-describedby');
		await expect.element(listbox).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByRole('paragraph')).not.toBeInTheDocument();
	});

	it('renders the label, description, list and error in that order', async () => {
		const { listbox } = await setupInForm({ description: 'Pick one.', error: 'Choose a fruit.' });

		expectInDocumentOrder(
			page.getByText('Fruit', { exact: true }),
			page.getByText('Pick one.'),
			listbox,
			page.getByText('Choose a fruit.')
		);
	});

	it('submits the selected value, not its label, under its name', async () => {
		const { entries } = await setupInForm({ value: ['apricot'] });

		expect(entries()).toEqual([['fruit', 'apricot']]);
	});

	it('submits the newly selected value', async () => {
		const { entries } = await setupInForm({ value: ['apple'] });

		await option('Blueberry').click();

		await expect.poll(entries).toEqual([['fruit', 'blueberry']]);
	});

	it('submits an empty string when nothing is selected', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['fruit', '']]);
	});

	it('submits each selected value of a multiple listbox, in option order', async () => {
		const { entries } = await setupInForm({ multiple: true, value: ['blueberry', 'apple'] });

		expect(entries()).toEqual([
			['fruit', 'apple'],
			['fruit', 'blueberry']
		]);
		await option('Apricot').click();
		await expect.poll(entries).toEqual([
			['fruit', 'apple'],
			['fruit', 'apricot'],
			['fruit', 'blueberry']
		]);
	});

	it('submits nothing for a multiple listbox with nothing selected', async () => {
		const { entries } = await setupInForm({ multiple: true });

		expect(entries()).toEqual([]);
	});

	it.each([
		['single', false],
		['multiple', true]
	])('submits nothing when a %s listbox is disabled', async (_, multiple) => {
		const { entries } = await setupInForm({
			multiple,
			value: ['apple'],
			disabled: true,
			required: true
		});

		expect(entries()).toEqual([]);
	});

	it.each([
		['single', false],
		['multiple', true]
	])(
		'blocks submission while a required %s listbox is empty, and tells assistive technology',
		async (_, multiple) => {
			const { form, listbox } = await setupInForm({ multiple, required: true });
			expect(form.checkValidity()).toBe(false);
			await expect.element(listbox).toHaveAttribute('aria-required', 'true');

			await option('Apricot').click();

			await expect.poll(() => form.checkValidity()).toBe(true);
		}
	);

	it('blocks submission again once a required multiple listbox is emptied', async () => {
		const { form } = await setupInForm({ multiple: true, required: true, value: ['apple'] });
		expect(form.checkValidity()).toBe(true);

		await option('Apple').click();

		await expect.poll(() => form.checkValidity()).toBe(false);
	});

	it('is not required by default', async () => {
		const { form, listbox } = await setupInForm();

		expect(form.checkValidity()).toBe(true);
		await expect.element(listbox).not.toHaveAttribute('aria-required');
	});

	it('does not block submission when disabled, even if required', async () => {
		const { form } = await setupInForm({ required: true, disabled: true });

		expect(form.checkValidity()).toBe(true);
	});

	it('focuses the list and shows the browser’s message when a submit finds nothing selected', async () => {
		const { listbox, onsubmit } = await setupInForm({ required: true, description: 'Pick one.' });
		const message = requiredMessage();

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(listbox).toHaveFocus();
		await expect.element(page.getByText(message)).toBeInTheDocument();
		await expect.element(listbox).toHaveAccessibleDescription(`Pick one. ${message}`);
		await expect.element(listbox).toHaveAttribute('aria-invalid', 'true');
		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('clears the browser’s message once an option is selected', async () => {
		const { form, listbox } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(listbox).toHaveAttribute('aria-invalid', 'true');

		await option('Apple').click();

		await expect.element(listbox).not.toHaveAttribute('aria-invalid');
		await expect.element(page.getByText(requiredMessage())).not.toBeInTheDocument();
	});

	it('clears the browser’s message on reset', async () => {
		const { form, listbox, reset } = await setupInForm({ required: true });
		form.checkValidity();
		await expect.element(listbox).toHaveAttribute('aria-invalid', 'true');

		await reset();

		await expect.element(listbox).not.toHaveAttribute('aria-invalid');
	});

	// The browser's own message would point at the hidden input; no test can see the bubble itself.
	it('cancels the browser’s own message for the hidden constraint', async () => {
		const { form } = await setupInForm({ required: true });

		await expectInvalidPrevented(form);
	});

	it('shows its error in place of the browser’s message', async () => {
		const { form, listbox } = await setupInForm({ required: true, error: 'Choose a fruit.' });

		form.checkValidity();

		await expect.element(listbox).toHaveAccessibleDescription('Choose a fruit.');
	});

	it('leaves focus to an earlier invalid field when a submit is blocked', async () => {
		const { form, listbox } = await setupInForm({ required: true });
		const earlier = document.createElement('input');
		earlier.required = true;
		earlier.setAttribute('aria-label', 'Name');
		form.prepend(earlier);

		await userEvent.click(page.getByRole('button', { name: 'Submit' }));

		await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveFocus();
		await expect.element(listbox).toHaveAttribute('aria-invalid', 'true');
		// Firefox would leave the input's message up once the form is gone, eating later clicks.
		earlier.blur();
	});

	it('passes focus a script gives the required constraint on to the list', async () => {
		const { listbox } = await setupInForm({ required: true });
		const constraint = hiddenConstraint(listbox);

		// No user action reaches the hidden constraint; a script, such as a form library focusing the
		// first invalid field, can.
		constraint.focus();

		await expect.element(listbox).toHaveFocus();
	});

	it('keeps the required constraint, which lies over the list, out of sight', async () => {
		const { listbox } = await setupInForm({ required: true });
		const constraint = hiddenConstraint(listbox);

		expect(getComputedStyle(constraint).opacity).toBe('0');
	});

	it('keeps the required constraint out of the accessibility tree and the tab order', async () => {
		const { listbox } = await setupInForm({ required: true });
		await focusByTab(listbox);

		await userEvent.tab();

		await expect.element(page.getByRole('button', { name: 'Reset' })).toHaveFocus();
		await expect.element(page.getByRole('textbox')).not.toBeInTheDocument();
	});

	it('does not block submission because of an error', async () => {
		const { form } = await setupInForm({ value: ['apple'], error: 'Choose another fruit.' });

		expect(form.checkValidity()).toBe(true);
	});

	it.each([
		['single', false, ['apple'], 'Blueberry', [['fruit', 'apple']]],
		[
			'multiple',
			true,
			['apple', 'apricot'],
			'Blueberry',
			[
				['fruit', 'apple'],
				['fruit', 'apricot']
			]
		]
	])(
		'restores the initial selection of a %s listbox on reset and reports the change',
		async (_, multiple, value, pick, submitted) => {
			const { onchange, entries, reset } = await setupInForm({ multiple, value });
			await option(pick).click();
			onchange.mockClear();

			await reset();

			await expect.poll(entries).toEqual(submitted);
			expect(selectedNames()).toEqual(
				value.map((each) => fruits.find((f) => f.value === each)!.label)
			);
			expect(onchange).toHaveBeenCalledExactlyOnceWith(value);
		}
	);

	it.each([
		['with nothing changed', undefined, true],
		['back to nothing selected', 'Apricot', false]
	])('keeps the required constraint in step after a reset %s', async (_, pick, valid) => {
		const { form, reset } = await setupInForm({ required: true, value: pick ? [] : ['apple'] });
		if (pick) await option(pick).click();

		await reset();
		await afterReset();

		expect(form.checkValidity()).toBe(valid);
	});

	it('forgets the option last selected on reset, so Shift+Space selects only the focused one', async () => {
		const options = [...fruits, { value: 'cherry', label: 'Cherry' }];
		await setupInForm({ multiple: true, options });
		await option('Apple').click();

		// By keyboard, so focus is on Reset to come back from in every engine.
		await userEvent.keyboard('{Tab}{Enter}');
		await afterReset();
		expect(selectedNames()).toEqual([]);
		await userEvent.tab({ shift: true });
		await userEvent.keyboard('{End}{Shift>}[Space]{/Shift}');

		expect(selectedNames()).toEqual(['Cherry']);
	});

	it('leaves the selection and onchange alone on a reset with nothing changed', async () => {
		const { onchange, reset } = await setupInForm({ value: ['apple'] });

		await reset();
		await afterReset();

		expect(selectedNames()).toEqual(['Apple']);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, listbox, onchange, reset, unmount } = await setupInForm({ value: ['apple'] });
		await option('Blueberry').click();
		onchange.mockClear();
		const control = listbox.element().parentElement!;
		await unmount();
		form.append(control);

		await reset();
		await afterReset();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('ignores a reset that was cancelled', async () => {
		const { form, onchange, reset } = await setupInForm({ value: ['apple'] });
		await option('Blueberry').click();
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.preventDefault();
		});

		await reset();
		await afterReset();

		expect(selectedNames()).toEqual(['Blueberry']);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('does not submit on Enter', async () => {
		const { listbox, onsubmit } = await setupInForm({ value: ['apple'] });
		await focusByTab(listbox);

		await userEvent.keyboard('{Enter}');

		expect(onsubmit).not.toHaveBeenCalled();
	});

	it('takes focus and shows the browser’s message when outside the form it names', async () => {
		const { form, onsubmit } = await setupInForm({ value: ['apple'] });
		form.id = 'checkout';
		const outside = addToBody('<div></div>') as HTMLElement;
		await render(Listbox, {
			target: outside,
			props: { label: 'Dessert', options: fruits, form: 'checkout', required: true }
		});
		const dessert = page.getByRole('listbox', { name: 'Dessert' });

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
		await render(Listbox, {
			target: outside,
			props: {
				label: 'Dessert',
				options: fruits,
				name: 'dessert',
				form: 'checkout',
				multiple: true,
				value: ['apricot'],
				onchange
			}
		});
		expect(entries()).toEqual([
			['fruit', ''],
			['dessert', 'apricot']
		]);
		const dessert = page.getByRole('listbox', { name: 'Dessert' });
		await dessert.getByRole('option', { name: 'Blueberry' }).click();
		onchange.mockClear();

		await reset();

		await expect.poll(entries).toEqual([
			['fruit', ''],
			['dessert', 'apricot']
		]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(['apricot']);
	});
});

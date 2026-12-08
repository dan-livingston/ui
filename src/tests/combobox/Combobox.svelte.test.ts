import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { commands, page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Combobox, type ComboboxFilter, type ComboboxOption, type ComboboxProps } from '#lib';
import { rightToLeftPage } from '../fixtures/direction.js';
import { isOnTop } from '../fixtures/on-top.js';
import { fruits } from '../fixtures/fruits.js';
import { textSnippet } from '../fixtures/text-snippet.js';

async function setup(props: Partial<ComponentProps<typeof Combobox>> = {}) {
	const onchange = vi.fn();
	const result = await render(Combobox, { label: 'Fruit', options: fruits, onchange, ...props });
	const input = page.getByRole('combobox', { name: 'Fruit' });
	return { ...result, input, onchange };
}

/** The colors the given system color keywords resolve to on this page. */
function systemColors(...keywords: string[]): string[] {
	const probe = document.body.appendChild(document.createElement('div'));
	const colors = keywords.map((keyword) => {
		probe.style.color = keyword;
		return getComputedStyle(probe).color;
	});
	probe.remove();
	return colors;
}

const manyOptions = (length: number): ComboboxOption[] =>
	Array.from({ length }, (_, index) => ({ value: `${index}`, label: `Option ${index}` }));

const optionNames = () =>
	page
		.getByRole('option')
		.all()
		.map((option) => option.element().textContent.trim());

describe('Combobox', () => {
	it('starts collapsed and shows the selected label', async () => {
		const { input } = await setup({ value: 'apricot' });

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
			value: 'apple'
		});

		await rerender({ value: 'blueberry' });

		await expect.element(page.getByRole('combobox')).toHaveValue('Blueberry');
	});

	it('writes the selected value back through bind:value', async () => {
		let bound: string | undefined = 'apple';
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

		expect(bound).toBe('apricot');
	});

	it('can be disabled', async () => {
		const { input } = await setup({ disabled: true });

		await expect.element(input).toBeDisabled();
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
		const { input } = await setup({ value: 'apricot' });

		await open(input);

		await expect
			.element(page.getByRole('option', { name: 'Apricot' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.poll(() => page.getByRole('option', { selected: true }).all()).toHaveLength(1);
	});

	it('starts from the first enabled option when the current value is disabled', async () => {
		const { input } = await setup({ value: 'banana' });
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
		const { input } = await setup({ value: 'apricot' });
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
		expect(onchange).toHaveBeenCalledExactlyOnceWith('blueberry');
	});

	it('selects an option on click without losing focus', async () => {
		const { input, onchange } = await setup();
		await input.click();

		await page.getByRole('option', { name: 'Apricot' }).click();

		await expect.element(input).toHaveValue('Apricot');
		await expect.element(input).toHaveFocus();
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});

	it('ignores clicks on disabled options', async () => {
		const { input, onchange } = await setup();
		await input.click();

		await page.getByRole('option', { name: 'Banana' }).click({ force: true });

		await expect.element(input).toHaveValue('');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('does not fire onchange when reselecting the current value', async () => {
		const { input, onchange } = await setup({ value: 'apple' });
		await input.click();

		await page.getByRole('option', { name: 'Apple' }).click();

		expect(onchange).not.toHaveBeenCalled();
	});

	it('restores the label when the current value is picked again after typing', async () => {
		const { input, onchange } = await setup({ value: 'apple' });
		await input.fill('ap');

		await page.getByRole('option', { name: 'Apple' }).click();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('reverts typed text on Escape, then clears the value on a second Escape', async () => {
		const { input, onchange } = await setup({ value: 'apple' });
		await input.fill('blu');

		await userEvent.keyboard('{Escape}');
		await expect.element(input).toHaveValue('Apple');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');

		await userEvent.keyboard('{Escape}');
		await expect.element(input).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it('reverts unfinished text on blur', async () => {
		const { input, onchange } = await setup({ value: 'apple' });
		await input.fill('blu');

		await userEvent.tab();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it.each([
		['emptied', ''],
		['left blank', '   ']
	])('clears the value when the text is %s and the input loses focus', async (_, text) => {
		const { input, onchange } = await setup({ value: 'apple' });
		await input.fill(text);

		await userEvent.tab();

		await expect.element(input).toHaveValue('');
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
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

	function overrideToken(token: string, value: string) {
		document.documentElement.style.setProperty(token, value);
		onTestFinished(() => {
			document.documentElement.style.removeProperty(token);
		});
	}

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
			expect(chevron.y + chevron.height / 2).toBeCloseTo(field.y + field.height / 2, 0);
		}
	);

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
		await new Promise((resolve) => setTimeout(resolve));

		expect(onerror).not.toHaveBeenCalled();
	});

	it('marks the active option with the system highlight colors in forced colors mode', async () => {
		await commands.emulateForcedColors('active');
		onTestFinished(() => commands.emulateForcedColors('none'));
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

		document.documentElement.style.setProperty('--ui-radius-md', '12px');
		onTestFinished(() => {
			document.documentElement.style.removeProperty('--ui-radius-md');
		});

		expect(radius()).toBe('12px');
	});
});

describe('Combobox attributes', () => {
	const input = () => page.getByRole('combobox', { name: 'Fruit' }).element();
	const root = () => input().closest('.combobox');
	const hiddenInput = () => input().parentElement!.querySelector('input[type="hidden"]');

	function addToBody(html: string) {
		const template = document.createElement('template');
		template.innerHTML = html;
		const element = template.content.firstElementChild!;
		document.body.append(element);
		onTestFinished(() => {
			element.remove();
		});
		return element;
	}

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
			{ 'aria-invalid': 'true' }
		];
		const { input } = await setup(
			Object.assign({ value: 'apple' }, ...owned) as Partial<ComboboxProps>
		);

		await expect.element(input).toHaveAttribute('role', 'combobox');
		await expect.element(input).not.toHaveAttribute('aria-activedescendant');
		await expect.element(input).toHaveAttribute('type', 'text');
		await expect.element(input).toHaveAttribute('autocomplete', 'off');
		await expect.element(input).toHaveAttribute('aria-autocomplete', 'list');
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		await expect.element(input).not.toHaveAttribute('aria-invalid');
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
		const { input, onchange } = await setup({ value: 'apple', oninput, onblur });

		await input.fill('');
		await expect.element(input).toHaveAttribute('aria-expanded', 'true');
		await userEvent.tab();

		expect(oninput).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
		expect(onblur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
		expect(onblur.mock.invocationCallOrder[0]).toBeLessThan(onchange.mock.invocationCallOrder[0]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith(undefined);
	});

	it('passes through handlers it does not use', async () => {
		const onfocus = vi.fn();
		const { input } = await setup({ onfocus });

		await input.click();

		expect(onfocus).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
	});
});

describe('Combobox in a form', () => {
	async function setupInForm(props: Partial<ComponentProps<typeof Combobox>> = {}) {
		const form = document.createElement('form');
		document.body.append(form);
		onTestFinished(() => {
			form.remove();
		});
		const onsubmit = vi.fn((event: SubmitEvent) => {
			event.preventDefault();
		});
		form.addEventListener('submit', onsubmit);
		const onchange = vi.fn();
		const { unmount } = await render(Combobox, {
			target: form,
			props: { label: 'Fruit', options: fruits, name: 'fruit', onchange, ...props }
		});
		form.insertAdjacentHTML('beforeend', '<button type="reset">Reset</button>');
		const input = page.getByRole('combobox', { name: 'Fruit' });
		const entries = () => [...new FormData(form)];
		const reset = () => userEvent.click(page.getByRole('button', { name: 'Reset' }));
		return { form, input, onchange, onsubmit, entries, reset, unmount };
	}

	const afterReset = () => new Promise((resolve) => setTimeout(resolve));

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

		await expect.element(input).toHaveAccessibleDescription(description);
		for (const text of [props.description, props.error].filter((part) => part !== undefined)) {
			expect(page.getByText(text).element().closest('[aria-live]')).toBeNull();
		}
		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
		if (invalid) await expect.element(input).toHaveAttribute('aria-invalid', 'true');
		else await expect.element(input).not.toHaveAttribute('aria-invalid');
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
		const parts = [
			page.getByText('Fruit', { exact: true }),
			page.getByText('Pick one.'),
			input,
			page.getByText('Choose a fruit.')
		].map((part) => part.element());

		for (const [index, part] of parts.slice(1).entries()) {
			expect(parts[index].compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
				Node.DOCUMENT_POSITION_FOLLOWING
			);
		}
	});

	it('submits the value, not the visible label, under its name', async () => {
		const { entries } = await setupInForm({ value: 'apricot' });

		expect(entries()).toEqual([['fruit', 'apricot']]);
	});

	it('submits the newly selected value', async () => {
		const { input, entries } = await setupInForm({ value: 'apple' });
		await input.fill('blue');

		await userEvent.keyboard('{ArrowDown}{Enter}');

		await expect.poll(entries).toEqual([['fruit', 'blueberry']]);
	});

	it('submits an empty string when there is no value', async () => {
		const { entries } = await setupInForm();

		expect(entries()).toEqual([['fruit', '']]);
	});

	it('submits nothing when disabled', async () => {
		const { entries } = await setupInForm({ value: 'apple', disabled: true });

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
		const { form } = await setupInForm({ value: 'apple', error: 'Choose another fruit.' });

		expect(form.checkValidity()).toBe(true);
	});

	it('restores the initial value on reset and reports the change', async () => {
		const { input, onchange, entries, reset } = await setupInForm({ value: 'apple' });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();

		await reset();

		await expect.element(input).toHaveValue('Apple');
		await expect.poll(entries).toEqual([['fruit', 'apple']]);
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apple');
	});

	it('keeps showing the label after a reset with nothing changed', async () => {
		const { input, onchange, reset } = await setupInForm({ value: 'apple' });

		await reset();
		await afterReset();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).not.toHaveBeenCalled();
	});

	it('stops listening for resets once unmounted', async () => {
		const { form, input, onchange, reset, unmount } = await setupInForm({ value: 'apple' });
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
		const { form, input, onchange, reset } = await setupInForm({ value: 'apple' });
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
		const { onsubmit } = await setupInForm({ value: 'apple' });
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
				value: 'apricot'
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
			props: { label: 'Dessert', options: fruits, form: 'checkout', value: 'apricot', onchange }
		});
		const dessert = page.getByRole('combobox', { name: 'Dessert' });
		await dessert.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();

		await reset();

		await expect.element(dessert).toHaveValue('Apricot');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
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
			props: { label: 'Dessert', options: fruits, value: 'apricot', onchange, ...props }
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
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
	});

	it('restores its value when the form named by form is rendered after it', async () => {
		const { dessert, onchange, pickBlueberry } = await renderOutside({ form: 'checkout' });
		await pickBlueberry();
		const { form, reset } = await setupInForm();
		form.id = 'checkout';

		await reset();
		await afterReset();

		await expect.element(dessert).toHaveValue('Apricot');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apricot');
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
		const { form, input, onchange, reset } = await setupInForm({ value: 'apple' });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();
		form.addEventListener('reset', (event) => {
			event.stopPropagation();
		});

		await reset();
		await afterReset();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apple');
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
			props: { label: 'Fruit', options: fruits, value: 'apple', onchange }
		});
		const input = page.getByRole('combobox', { name: 'Fruit' });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();

		form.reset();
		await afterReset();

		await expect.element(input).toHaveValue('Apple');
		expect(onchange).toHaveBeenCalledExactlyOnceWith('apple');
	});
});

import { createRawSnippet, type ComponentProps } from 'svelte';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent, type Locator } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Combobox, type ComboboxFilter, type ComboboxOption } from '#lib';

const fruits: ComboboxOption[] = [
	{ value: 'apple', label: 'Apple' },
	{ value: 'apricot', label: 'Apricot' },
	{ value: 'banana', label: 'Banana', disabled: true },
	{ value: 'blueberry', label: 'Blueberry' }
];

async function setup(props: Partial<ComponentProps<typeof Combobox>> = {}) {
	const onchange = vi.fn();
	await render(Combobox, { label: 'Fruit', options: fruits, onchange, ...props });
	const input = page.getByRole('combobox', { name: 'Fruit' });
	return { input, onchange };
}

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
		const { input, onchange, reset, unmount } = await setupInForm({ value: 'apple' });
		await input.fill('blue');
		await userEvent.keyboard('{ArrowDown}{Enter}');
		onchange.mockClear();
		await unmount();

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
});

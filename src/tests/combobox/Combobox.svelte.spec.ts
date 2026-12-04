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

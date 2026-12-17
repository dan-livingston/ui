import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ComboboxFixture from '../fixtures/ComboboxFixture.svelte';
import { fruits } from '../fixtures/fruits.js';
import {
	elementIds,
	has,
	hasAttribute,
	hiddenIn,
	isTag,
	one as oneOf,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof ComboboxFixture>> = {}) {
	const { body } = render(ComboboxFixture, {
		props: { label: 'Fruit', options: fruits, name: 'fruit', ...props }
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);

	return {
		elements,
		one,
		label: () => one((element) => element.name === 'label'),
		input: () => one(has('role', 'combobox')),
		hidden: () => hiddenIn(elements),
		listbox: () => one(has('role', 'listbox'))
	};
}

describe('Combobox on the server', () => {
	it('shows the selected label and submits the selected value', () => {
		const { input, hidden } = renderOnServer({ value: ['apricot'] });

		expect(input().attributes.value).toBe('Apricot');
		expect(hidden().attributes).toMatchObject({ name: 'fruit', value: 'apricot' });
	});

	it('submits an empty string without a value', () => {
		const { input, hidden } = renderOnServer();

		// An input without a value attribute is empty too; what must not render is "undefined".
		expect(input().attributes.value ?? '').toBe('');
		expect(hidden().attributes.value ?? '').toBe('');
	});

	it('starts collapsed, with the listbox a closed manual popover', () => {
		const { input, listbox, elements } = renderOnServer({ value: ['apple'] });

		expect(input().attributes['aria-expanded']).toBe('false');
		expect(input().attributes).not.toHaveProperty('aria-activedescendant');
		expect(listbox().attributes.popover).toBe('manual');
		const options = elements.filter(has('role', 'option'));
		expect(options.map((option) => option.attributes['aria-selected'])).toEqual(
			fruits.map(() => 'false')
		);
	});

	it('connects the label and listbox to the input', () => {
		const { label, input, listbox } = renderOnServer();

		expect(label().attributes.for).toBe(input().attributes.id);
		expect(input().attributes['aria-controls']).toBe(listbox().attributes.id);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, description: 'Pick one', error: 'Required' });

		expect(elements.filter(has('role', 'combobox'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids.length).toBeGreaterThan(0);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('renders the description and error, linked to the input', () => {
		const { input, one } = renderOnServer({ description: 'Pick one', error: 'Required' });

		const description = one((element) => element.text === 'Pick one');
		const error = one((element) => element.text === 'Required');
		expect(input().attributes['aria-describedby']).toBe(
			`${String(description.attributes.id)} ${String(error.attributes.id)}`
		);
		expect(input().attributes['aria-invalid']).toBe('true');
	});

	it('appends a consumer aria-describedby after the description and error', () => {
		const { input, one } = renderOnServer({
			description: 'Pick one',
			error: 'Required',
			'aria-describedby': 'hint'
		});

		const description = one((element) => element.text === 'Pick one');
		const error = one((element) => element.text === 'Required');
		expect(input().attributes['aria-describedby']).toBe(
			`${String(description.attributes.id)} ${String(error.attributes.id)} hint`
		);
	});

	it('requires a value on the visible input', () => {
		const { input, hidden } = renderOnServer({ required: true });

		expect(input().attributes.required).toBeDefined();
		expect(hidden().attributes).not.toHaveProperty('required');
	});

	it('ties both inputs to the named form', () => {
		const { input, hidden } = renderOnServer({ form: 'order' });

		expect(input().attributes.form).toBe('order');
		expect(hidden().attributes.form).toBe('order');
	});

	it('marks disabled options', () => {
		const { one } = renderOnServer();
		const option = (text: string) =>
			one((element) => has('role', 'option')(element) && element.text.trim() === text);

		expect(option('Banana').attributes['aria-disabled']).toBe('true');
		expect(option('Apple').attributes).not.toHaveProperty('aria-disabled');
	});

	it('disables both inputs, so nothing is submitted', () => {
		const { input, hidden } = renderOnServer({ disabled: true });

		expect(input().attributes.disabled).toBeDefined();
		expect(hidden().attributes.disabled).toBeDefined();
	});

	it('renders options through the option snippet', () => {
		const { elements } = renderOnServer({ withOption: true });

		expect(elements.filter((element) => element.name === 'strong').map(({ text }) => text)).toEqual(
			fruits.map(({ label }) => label)
		);
	});

	it('renders the empty message’s live region, but not the message', () => {
		const { one } = renderOnServer({ withEmpty: true, options: [] });

		expect(one(has('role', 'status')).text.trim()).toBe('');
	});

	it('uses a consumer id for the input and everything that references it', () => {
		const { label, input } = renderOnServer({ id: 'fruit-input' });

		expect(input().attributes.id).toBe('fruit-input');
		expect(label().attributes.for).toBe('fruit-input');
	});

	it('puts other attributes on the visible input only', () => {
		const { input, hidden } = renderOnServer({ spellcheck: false, 'data-test': 'fruit' });

		expect(input().attributes).toMatchObject({ spellcheck: 'false', 'data-test': 'fruit' });
		expect(hidden().attributes).not.toHaveProperty('data-test');
	});

	it('shows a multiple combobox’s selection below an empty input, and submits each value', () => {
		const { input, elements, listbox } = renderOnServer({
			multiple: true,
			value: ['blueberry', 'apple'],
			withRemoveButtons: true
		});

		expect(input().attributes.value ?? '').toBe('');
		expect(listbox().attributes['aria-multiselectable']).toBe('true');
		const options = elements.filter(has('role', 'option'));
		expect(options.map((option) => option.attributes['aria-selected'])).toEqual([
			'true',
			'false',
			'false',
			'true'
		]);
		const selection = elements.filter(
			(element) => element.name === 'li' && !has('role', 'option')(element)
		);
		expect(selection.map((item) => item.text.trim())).toEqual(['Apple', 'Blueberry']);
		expect(elements.filter(isTag('button')).map((button) => button.attributes)).toEqual([
			expect.objectContaining({ type: 'button', 'aria-label': 'Remove Apple' }),
			expect.objectContaining({ type: 'button', 'aria-label': 'Remove Blueberry' })
		]);
		const hidden = elements.filter(has('type', 'hidden'));
		expect(hidden.map((input) => [input.attributes.name, input.attributes.value])).toEqual([
			['fruit', 'apple'],
			['fruit', 'blueberry']
		]);
	});

	it('submits nothing from an empty multiple combobox', () => {
		const { elements } = renderOnServer({ multiple: true });

		expect(elements.filter(has('type', 'hidden'))).toEqual([]);
	});

	it('requires a multiple combobox’s value through a hidden constraint, not the input', () => {
		const { input, elements } = renderOnServer({ multiple: true, required: true });

		expect(input().attributes).not.toHaveProperty('required');
		expect(input().attributes['aria-required']).toBe('true');
		const constraint = oneOf(elements, hasAttribute('data-ui-hidden-constraint'));
		expect(constraint.attributes.required).toBeDefined();
		expect(constraint.attributes.value ?? '').toBe('');
	});

	it('disables a multiple combobox’s hidden inputs and remove buttons, so nothing is submitted', () => {
		const { elements } = renderOnServer({
			multiple: true,
			value: ['apple', 'blueberry'],
			withRemoveButtons: true,
			disabled: true
		});

		const hidden = elements.filter(has('type', 'hidden'));
		const buttons = elements.filter(isTag('button'));
		expect(hidden).toHaveLength(2);
		expect(buttons).toHaveLength(2);
		for (const element of [...hidden, ...buttons]) {
			expect(element.attributes.disabled).toBeDefined();
		}
	});
});

import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ComboboxFixture from '../fixtures/ComboboxFixture.svelte';
import { fruits } from '../fixtures/fruits.js';
import { serverElements, type ServerElement } from '../fixtures/server-html.js';

const has = (name: string, value: string) => (element: ServerElement) =>
	element.attributes[name] === value;

function renderOnServer(props: Partial<ComponentProps<typeof ComboboxFixture>> = {}) {
	const { body } = render(ComboboxFixture, {
		props: { label: 'Fruit', options: fruits, name: 'fruit', ...props }
	});
	const elements = serverElements(body);

	/** The one element matching `predicate`. */
	const one = (predicate: (element: ServerElement) => boolean) => {
		const found = elements.filter(predicate);
		expect(found).toHaveLength(1);
		return found[0];
	};

	return {
		elements,
		one,
		label: () => one((element) => element.name === 'label'),
		input: () => one(has('role', 'combobox')),
		hidden: () => one(has('type', 'hidden')),
		listbox: () => one(has('role', 'listbox'))
	};
}

describe('Combobox on the server', () => {
	it('shows the selected label and submits the selected value', () => {
		const { input, hidden } = renderOnServer({ value: 'apricot' });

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
		const { input, listbox, elements } = renderOnServer({ value: 'apple' });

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
		const ids = elements.flatMap(({ attributes }) =>
			typeof attributes.id === 'string' ? [attributes.id] : []
		);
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

		expect(one((element) => element.text === 'Banana').attributes['aria-disabled']).toBe('true');
		expect(one((element) => element.text === 'Apple').attributes).not.toHaveProperty(
			'aria-disabled'
		);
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
});

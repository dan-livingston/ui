import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SelectFixture from '../fixtures/SelectFixture.svelte';
import { fruits } from '../fixtures/fruits.js';
import { has, one as oneOf, serverElements, type ServerElement } from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof SelectFixture>> = {}) {
	const { body } = render(SelectFixture, {
		props: { label: 'Fruit', options: fruits, name: 'fruit', ...props }
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);

	return {
		elements,
		one,
		label: () => one((element) => element.name === 'label'),
		button: () => one(has('role', 'combobox')),
		/** The text the button shows, from the span inside it. */
		shown: () =>
			one(
				(element) =>
					element.name === 'span' && String(element.attributes.class).split(' ').includes('value')
			).text.trim(),
		hidden: () => one(has('type', 'hidden')),
		required: () => elements.filter((element) => element.attributes.required !== undefined),
		listbox: () => one(has('role', 'listbox'))
	};
}

describe('Select on the server', () => {
	it('shows the selected label and submits the selected value', () => {
		const { shown, hidden } = renderOnServer({ value: 'apricot' });

		expect(shown()).toBe('Apricot');
		expect(hidden().attributes).toMatchObject({ name: 'fruit', value: 'apricot' });
	});

	it('shows the placeholder and submits an empty string without a value', () => {
		const { shown, hidden } = renderOnServer({ placeholder: 'Choose a fruit' });

		expect(shown()).toBe('Choose a fruit');
		// An input without a value attribute is empty too; what must not render is "undefined".
		expect(hidden().attributes.value ?? '').toBe('');
	});

	it('renders an empty button without a value or placeholder', () => {
		const { shown } = renderOnServer();

		expect(shown()).toBe('');
	});

	it('starts collapsed, with the listbox a closed manual popover', () => {
		const { button, listbox, elements } = renderOnServer({ value: 'apple' });

		expect(button().attributes).toMatchObject({
			type: 'button',
			'aria-expanded': 'false',
			'aria-haspopup': 'listbox'
		});
		expect(button().attributes).not.toHaveProperty('aria-activedescendant');
		expect(listbox().attributes.popover).toBe('manual');
		const options = elements.filter(has('role', 'option'));
		expect(options.map((option) => option.attributes['aria-selected'])).toEqual(
			fruits.map(() => 'false')
		);
	});

	it('connects the label and listbox to the button', () => {
		const { label, button, listbox } = renderOnServer();

		expect(label().attributes.for).toBe(button().attributes.id);
		expect(button().attributes['aria-controls']).toBe(listbox().attributes.id);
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

	it('renders the description and error, linked to the button, and a consumer aria-describedby after them', () => {
		const { button, one } = renderOnServer({
			description: 'Pick one',
			error: 'Required',
			'aria-describedby': 'hint'
		});

		const description = one((element) => element.text === 'Pick one');
		const error = one((element) => element.text === 'Required');
		expect(button().attributes['aria-describedby']).toBe(
			`${String(description.attributes.id)} ${String(error.attributes.id)} hint`
		);
		expect(button().attributes['aria-invalid']).toBe('true');
	});

	it('carries required on a field of its own, and tells assistive technology', () => {
		const { button, hidden, required } = renderOnServer({ required: true, value: 'apple' });

		expect(button().attributes['aria-required']).toBe('true');
		expect(hidden().attributes).not.toHaveProperty('required');
		const [constraint] = required();
		expect(required()).toHaveLength(1);
		expect(constraint.attributes).toMatchObject({ tabindex: '-1', 'aria-hidden': 'true' });
		expect(constraint.attributes).not.toHaveProperty('name');
		expect(constraint.attributes.value).toBe('apple');
	});

	it('renders no required field without required', () => {
		const { button, required } = renderOnServer();

		expect(required()).toEqual([]);
		expect(button().attributes).not.toHaveProperty('aria-required');
	});

	it('ties the button and its fields to the named form', () => {
		const { button, hidden, required } = renderOnServer({ form: 'order', required: true });

		expect(button().attributes.form).toBe('order');
		expect(hidden().attributes.form).toBe('order');
		expect(required()[0].attributes.form).toBe('order');
	});

	it('marks disabled options', () => {
		const { one } = renderOnServer();

		expect(one((element) => element.text === 'Banana').attributes['aria-disabled']).toBe('true');
		expect(one((element) => element.text === 'Apple').attributes).not.toHaveProperty(
			'aria-disabled'
		);
	});

	it('disables the button and its fields, so nothing is submitted or required', () => {
		const { button, hidden, required } = renderOnServer({ disabled: true, required: true });

		expect(button().attributes.disabled).toBeDefined();
		expect(hidden().attributes.disabled).toBeDefined();
		expect(required()[0].attributes.disabled).toBeDefined();
	});

	it('renders options through the option snippet', () => {
		const { elements } = renderOnServer({ withOption: true });

		expect(elements.filter((element) => element.name === 'strong').map(({ text }) => text)).toEqual(
			fruits.map(({ label }) => label)
		);
	});

	it('uses a consumer id for the button and everything that references it', () => {
		const { label, button } = renderOnServer({ id: 'fruit-button' });

		expect(button().attributes.id).toBe('fruit-button');
		expect(label().attributes.for).toBe('fruit-button');
	});

	it('puts other attributes on the button only', () => {
		const { button, hidden } = renderOnServer({ title: 'Pick', 'data-test': 'fruit' });

		expect(button().attributes).toMatchObject({ title: 'Pick', 'data-test': 'fruit' });
		expect(hidden().attributes).not.toHaveProperty('data-test');
	});
});

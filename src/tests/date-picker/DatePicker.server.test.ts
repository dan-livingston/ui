import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DatePickerFixture from '../fixtures/DatePickerFixture.svelte';
import {
	elementIds,
	has,
	hiddenIn,
	isTag,
	one as oneOf,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof DatePickerFixture>> = {}) {
	const { body } = render(DatePickerFixture, {
		props: { label: 'Due date', name: 'due', ...props }
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);

	return {
		elements,
		one,
		label: () => one(isTag('label')),
		input: () => one(has('type', 'text')),
		hidden: () => hiddenIn(elements),
		button: () => one(has('aria-label', 'Choose date')),
		dialog: () => one(isTag('dialog'))
	};
}

describe('DatePicker on the server', () => {
	it('shows its value in the locale’s numeric form and submits it as YYYY-MM-DD', () => {
		const { input, hidden } = renderOnServer({ value: '2026-03-12' });

		expect(input().attributes.value).toBe('03/12/2026');
		expect(hidden().attributes).toMatchObject({ name: 'due', value: '2026-03-12' });
	});

	it('writes its value in the form of its locale', () => {
		const { input } = renderOnServer({ value: '2026-03-12', locale: 'de' });

		expect(input().attributes.value).toBe('12.03.2026');
	});

	it('writes its value in the digits of its locale', () => {
		const { input } = renderOnServer({ value: '2026-03-12', locale: 'ar-EG' });

		expect(input().attributes.value).toBe('١٢‏/٠٣‏/٢٠٢٦');
	});

	it('names the button after the selected date given changeButtonLabel', () => {
		const { one } = renderOnServer({ value: '2026-03-12', withChangeLabel: true });

		expect(one(has('aria-haspopup', 'dialog')).attributes['aria-label']).toBe(
			'Change date, Thursday, March 12, 2026'
		);
	});

	it('submits an empty string without a value', () => {
		const { input, hidden } = renderOnServer();

		// An input without a value attribute is empty too; what must not render is "undefined".
		expect(input().attributes.value ?? '').toBe('');
		expect(hidden().attributes.value ?? '').toBe('');
	});

	it('connects the label to the input, beside a button that opens a dialog', () => {
		const { label, input, button } = renderOnServer();

		expect(label().attributes.for).toBe(input().attributes.id);
		expect(button().attributes).toMatchObject({ type: 'button', 'aria-haspopup': 'dialog' });
	});

	it('renders its dialog closed and empty, so no calendar depends on the server’s clock', () => {
		const { dialog, elements } = renderOnServer({ value: '2026-03-12' });

		expect(dialog().attributes).toMatchObject({ 'aria-modal': 'true', 'aria-label': 'Due date' });
		expect(dialog().attributes).not.toHaveProperty('open');
		expect(elements.filter(has('role', 'grid'))).toEqual([]);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, description: 'Pick one', error: 'Required' });

		expect(elements.filter(has('type', 'text'))).toHaveLength(2);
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
		const { input, hidden } = renderOnServer({ form: 'invoice' });

		expect(input().attributes.form).toBe('invoice');
		expect(hidden().attributes.form).toBe('invoice');
	});

	it('disables the inputs and the button, so nothing is submitted', () => {
		const { input, hidden, button } = renderOnServer({ disabled: true });

		expect(input().attributes.disabled).toBeDefined();
		expect(hidden().attributes.disabled).toBeDefined();
		expect(button().attributes.disabled).toBeDefined();
	});

	it('uses a consumer id for the input and the label', () => {
		const { label, input } = renderOnServer({ id: 'due-input' });

		expect(input().attributes.id).toBe('due-input');
		expect(label().attributes.for).toBe('due-input');
	});

	it('puts other attributes on the visible input only', () => {
		const { input, hidden } = renderOnServer({ placeholder: 'MM/DD/YYYY', 'data-test': 'due' });

		expect(input().attributes).toMatchObject({ placeholder: 'MM/DD/YYYY', 'data-test': 'due' });
		expect(hidden().attributes).not.toHaveProperty('data-test');
	});
});

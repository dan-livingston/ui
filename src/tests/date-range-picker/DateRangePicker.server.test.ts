import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DateRangePickerFixture from '../fixtures/DateRangePickerFixture.svelte';
import {
	elementIds,
	has,
	isTag,
	one as oneOf,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof DateRangePickerFixture>> = {}) {
	const { body } = render(DateRangePickerFixture, {
		props: { label: 'Stay', startName: 'check-in', endName: 'check-out', ...props }
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);
	const fields = () => elements.filter(has('type', 'text'));
	const hidden = () => elements.filter(has('type', 'hidden'));

	return {
		elements,
		one,
		group: () => one(has('role', 'group')),
		labels: () => elements.filter(isTag('label')),
		fields,
		start: () => fields()[0],
		end: () => fields()[1],
		hidden,
		button: () => one(has('aria-haspopup', 'dialog')),
		dialog: () => one(isTag('dialog'))
	};
}

describe('DateRangePicker on the server', () => {
	it('shows its dates in the locale’s numeric form and submits them as YYYY-MM-DD', () => {
		const { start, end, hidden } = renderOnServer({
			value: { start: '2026-03-12', end: '2026-03-15' }
		});

		expect(start().attributes.value).toBe('03/12/2026');
		expect(end().attributes.value).toBe('03/15/2026');
		expect(hidden().map(({ attributes }) => [attributes.name, attributes.value])).toEqual([
			['check-in', '2026-03-12'],
			['check-out', '2026-03-15']
		]);
	});

	it('writes its dates in the form and digits of its locale', () => {
		const { start, end } = renderOnServer({
			value: { start: '2026-03-12', end: '2026-03-15' },
			locale: 'ar-EG'
		});

		expect(start().attributes.value).toBe('١٢‏/٠٣‏/٢٠٢٦');
		expect(end().attributes.value).toBe('١٥‏/٠٣‏/٢٠٢٦');
	});

	it('names the button after the selected range given changeButtonLabel', () => {
		const { button } = renderOnServer({
			value: { start: '2026-03-12', end: '2026-03-15' },
			withChangeLabel: true
		});

		expect(button().attributes['aria-label']).toBe(
			'Change dates, Thursday, March 12, 2026 to Sunday, March 15, 2026'
		);
	});

	it('submits empty strings without a value', () => {
		const { fields, hidden } = renderOnServer();

		// An input without a value attribute is empty too; what must not render is "undefined".
		for (const input of [...fields(), ...hidden()]) {
			expect(input.attributes.value ?? '').toBe('');
		}
	});

	it('groups the fields under its label, each field labelled, beside a button that opens a dialog', () => {
		const { one, group, labels, start, end, button } = renderOnServer();

		const label = one((element) => element.text === 'Stay');
		expect(group().attributes['aria-labelledby']).toBe(label.attributes.id);
		expect(labels().map(({ attributes }) => attributes.for)).toEqual([
			start().attributes.id,
			end().attributes.id
		]);
		expect(labels().map(({ text }) => text)).toEqual(['Check-in', 'Check-out']);
		expect(button().attributes).toMatchObject({ type: 'button', 'aria-label': 'Choose dates' });
	});

	it('names the group by its label, then a consumer aria-labelledby', () => {
		const { one, group } = renderOnServer({ 'aria-labelledby': 'trip' });

		const label = one((element) => element.text === 'Stay');
		expect(group().attributes['aria-labelledby']).toBe(`${String(label.attributes.id)} trip`);
	});

	it('renders its dialog closed and empty, so no calendar depends on the server’s clock', () => {
		const { dialog, elements } = renderOnServer({
			value: { start: '2026-03-12', end: '2026-03-15' }
		});

		expect(dialog().attributes).toMatchObject({ 'aria-modal': 'true', 'aria-label': 'Stay' });
		expect(dialog().attributes).not.toHaveProperty('open');
		expect(elements.filter(has('role', 'grid'))).toEqual([]);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, description: 'Pick two', error: 'Required' });

		expect(elements.filter(has('role', 'group'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids.length).toBeGreaterThan(0);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('renders the description and error, linked to both fields after them, with a consumer aria-describedby', () => {
		const { fields, one } = renderOnServer({
			description: 'Pick two',
			error: 'Required',
			'aria-describedby': 'hint'
		});

		const description = one((element) => element.text === 'Pick two');
		const error = one((element) => element.text === 'Required');
		for (const field of fields()) {
			expect(field.attributes['aria-describedby']).toBe(
				`${String(description.attributes.id)} ${String(error.attributes.id)} hint`
			);
			expect(field.attributes['aria-invalid']).toBe('true');
		}
	});

	it('requires both visible fields', () => {
		const { fields, hidden } = renderOnServer({ required: true });

		for (const field of fields()) expect(field.attributes.required).toBeDefined();
		for (const input of hidden()) expect(input.attributes).not.toHaveProperty('required');
	});

	it('ties every input to the named form', () => {
		const { fields, hidden } = renderOnServer({ form: 'booking' });

		for (const input of [...fields(), ...hidden()]) expect(input.attributes.form).toBe('booking');
	});

	it('disables the inputs and the button, so nothing is submitted', () => {
		const { fields, hidden, button } = renderOnServer({ disabled: true });

		for (const input of [...fields(), ...hidden()]) expect(input.attributes.disabled).toBeDefined();
		expect(button().attributes.disabled).toBeDefined();
	});

	it('puts other attributes on the group only', () => {
		const { group, fields, hidden } = renderOnServer({ 'data-test': 'stay', title: 'Your stay' });

		expect(group().attributes).toMatchObject({ 'data-test': 'stay', title: 'Your stay' });
		for (const input of [...fields(), ...hidden()]) {
			expect(input.attributes).not.toHaveProperty('data-test');
		}
	});
});

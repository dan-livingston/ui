import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ListboxFixture from '../fixtures/ListboxFixture.svelte';
import { fruits } from '../fixtures/fruits.js';
import {
	elementIds,
	has,
	hasAttribute,
	hasClass,
	one as oneOf,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof ListboxFixture>> = {}) {
	const { body } = render(ListboxFixture, {
		props: { label: 'Fruit', options: fruits, name: 'fruit', ...props }
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);

	return {
		elements,
		one,
		label: () => one(hasClass('label')),
		listbox: () => one(has('role', 'listbox')),
		options: () => elements.filter(has('role', 'option')),
		/** The hidden inputs that submit under the listbox's name. */
		submitted: () =>
			elements.filter((element) => has('type', 'hidden')(element) && 'name' in element.attributes),
		/** The hidden input that follows the form for resets, which submits nothing. */
		resetAnchor: () =>
			one((element) => has('type', 'hidden')(element) && !('name' in element.attributes)),
		required: () => elements.filter(hasAttribute('required'))
	};
}

const selectedOf = (options: ServerElement[]) =>
	options.map((option) => option.attributes['aria-selected']);

describe('Listbox on the server', () => {
	it('marks the selected option and submits its value', () => {
		const { options, submitted } = renderOnServer({ value: ['apricot'] });

		expect(selectedOf(options())).toEqual(['false', 'true', 'false', 'false']);
		expect(submitted()).toHaveLength(1);
		expect(submitted()[0].attributes).toMatchObject({ name: 'fruit', value: 'apricot' });
	});

	it('selects nothing and submits an empty string without a value', () => {
		const { options, submitted } = renderOnServer();

		expect(selectedOf(options())).toEqual(['false', 'false', 'false', 'false']);
		expect(submitted()).toHaveLength(1);
		// An input without a value attribute is empty too; what must not render is "undefined".
		expect(submitted()[0].attributes.value ?? '').toBe('');
	});

	it('marks a multiple listbox, selecting and submitting every value it names', () => {
		const { listbox, options, submitted } = renderOnServer({
			multiple: true,
			value: ['blueberry', 'apple']
		});

		expect(listbox().attributes['aria-multiselectable']).toBe('true');
		expect(selectedOf(options())).toEqual(['true', 'false', 'false', 'true']);
		expect(submitted().map(({ attributes }) => attributes.value)).toEqual(['apple', 'blueberry']);
	});

	it('submits nothing from a multiple listbox with nothing selected', () => {
		const { listbox, submitted } = renderOnServer({ multiple: true });

		expect(submitted()).toEqual([]);
		expect(listbox().attributes['aria-multiselectable']).toBe('true');
	});

	it('renders a single listbox as such, in the tab order, with no option focused', () => {
		const { listbox } = renderOnServer({ value: ['apple'] });

		expect(listbox().name).toBe('ul');
		expect(listbox().attributes.tabindex).toBe('0');
		expect(listbox().attributes).not.toHaveProperty('aria-multiselectable');
		expect(listbox().attributes).not.toHaveProperty('aria-activedescendant');
	});

	it('names the listbox by its label', () => {
		const { label, listbox } = renderOnServer();

		expect(label().text).toBe('Fruit');
		expect(listbox().attributes['aria-labelledby']).toBe(label().attributes.id);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, description: 'Pick one', error: 'Required' });

		expect(elements.filter(has('role', 'listbox'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids.length).toBeGreaterThan(0);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('renders the description and error, linked to the list, and a consumer aria-describedby after them', () => {
		const { listbox, one } = renderOnServer({
			description: 'Pick one',
			error: 'Required',
			'aria-describedby': 'hint'
		});

		const description = one((element) => element.text === 'Pick one');
		const error = one((element) => element.text === 'Required');
		expect(listbox().attributes['aria-describedby']).toBe(
			`${String(description.attributes.id)} ${String(error.attributes.id)} hint`
		);
		expect(listbox().attributes['aria-invalid']).toBe('true');
	});

	it('carries required on a field of its own, and tells assistive technology', () => {
		const { listbox, submitted, required } = renderOnServer({ required: true, value: ['apple'] });

		expect(listbox().attributes['aria-required']).toBe('true');
		expect(submitted()[0].attributes).not.toHaveProperty('required');
		const [constraint] = required();
		expect(required()).toHaveLength(1);
		expect(constraint.attributes).toMatchObject({ tabindex: '-1', 'aria-hidden': 'true' });
		expect(constraint.attributes).not.toHaveProperty('name');
		expect(constraint.attributes.value).toBe('selected');
	});

	it('leaves the required field empty while nothing is selected', () => {
		const { required } = renderOnServer({ required: true, multiple: true });

		expect(required()[0].attributes.value ?? '').toBe('');
	});

	it('renders no required field without required', () => {
		const { listbox, required } = renderOnServer();

		expect(required()).toEqual([]);
		expect(listbox().attributes).not.toHaveProperty('aria-required');
	});

	it('ties its fields to the named form', () => {
		const { submitted, required, resetAnchor } = renderOnServer({
			form: 'order',
			required: true
		});

		expect(submitted()[0].attributes.form).toBe('order');
		expect(required()[0].attributes.form).toBe('order');
		expect(resetAnchor().attributes.form).toBe('order');
	});

	it('marks disabled options', () => {
		const { options } = renderOnServer();

		expect(options().map((option) => option.attributes['aria-disabled'])).toEqual([
			undefined,
			undefined,
			'true',
			undefined
		]);
	});

	it('takes a disabled listbox out of the tab order and disables its fields', () => {
		const { listbox, submitted, required } = renderOnServer({
			disabled: true,
			required: true,
			value: ['apple']
		});

		expect(listbox().attributes['aria-disabled']).toBe('true');
		expect(listbox().attributes).not.toHaveProperty('tabindex');
		expect(submitted()[0].attributes.disabled).toBeDefined();
		expect(required()[0].attributes.disabled).toBeDefined();
	});

	it('renders options through the option snippet', () => {
		const { elements } = renderOnServer({ withOption: true });

		expect(elements.filter((element) => element.name === 'strong').map(({ text }) => text)).toEqual(
			fruits.map(({ label }) => label)
		);
	});

	it('uses a consumer id for the list', () => {
		const { listbox } = renderOnServer({ id: 'fruit-list' });

		expect(listbox().attributes.id).toBe('fruit-list');
	});

	it('adds a consumer aria-labelledby after its label', () => {
		const { label, listbox } = renderOnServer({ 'aria-labelledby': 'season' });

		expect(listbox().attributes['aria-labelledby']).toBe(`${String(label().attributes.id)} season`);
	});

	it('puts other attributes on the list only', () => {
		const { listbox, submitted } = renderOnServer({ title: 'Pick', 'data-test': 'fruit' });

		expect(listbox().attributes).toMatchObject({ title: 'Pick', 'data-test': 'fruit' });
		expect(submitted()[0].attributes).not.toHaveProperty('data-test');
	});
});

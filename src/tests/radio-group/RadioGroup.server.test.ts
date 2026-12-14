import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import RadioGroupFixture from '../fixtures/RadioGroupFixture.svelte';
import { describedFruits, fruits } from '../fixtures/fruits.js';
import {
	elementIds,
	has,
	hasAttribute,
	hasClass,
	isResetAnchor,
	isSubmittedInput,
	one as oneOf,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof RadioGroupFixture>> = {}) {
	const { body } = render(RadioGroupFixture, {
		props: { label: 'Fruit', options: fruits, name: 'fruit', ...props }
	});
	const elements = serverElements(body);

	const one = (predicate: (element: ServerElement) => boolean) => oneOf(elements, predicate);

	return {
		elements,
		one,
		label: () => one(hasClass('label')),
		group: () => one(has('role', 'radiogroup')),
		radios: () => elements.filter(has('role', 'radio')),
		/** The hidden input that submits under the group's name. */
		submitted: () => one(isSubmittedInput),
		/** The hidden input that follows the form for resets, which submits nothing. */
		resetAnchor: () => one(isResetAnchor),
		required: () => elements.filter(hasAttribute('required'))
	};
}

const attributeOf = (radios: ServerElement[], name: string) =>
	radios.map((radio) => radio.attributes[name]);

describe('RadioGroup on the server', () => {
	it('checks the radio its value names, makes it the tab stop, and submits its value', () => {
		const { radios, submitted } = renderOnServer({ value: 'apricot' });

		expect(attributeOf(radios(), 'aria-checked')).toEqual(['false', 'true', 'false', 'false']);
		expect(attributeOf(radios(), 'tabindex')).toEqual(['-1', '0', undefined, '-1']);
		expect(submitted().attributes).toMatchObject({ name: 'fruit', value: 'apricot' });
		expect(submitted().attributes).not.toHaveProperty('disabled');
	});

	it('checks nothing, puts the tab stop on the first radio, and submits nothing without a value', () => {
		const { radios, submitted } = renderOnServer();

		expect(attributeOf(radios(), 'aria-checked')).toEqual(['false', 'false', 'false', 'false']);
		expect(attributeOf(radios(), 'tabindex')).toEqual(['0', '-1', undefined, '-1']);
		expect(submitted().attributes.disabled).toBeDefined();
		// An input without a value attribute is empty too; what must not render is "undefined".
		expect(submitted().attributes.value ?? '').toBe('');
	});

	it('names the group by its label and gives its orientation', () => {
		const { label, group } = renderOnServer({ orientation: 'horizontal' });

		expect(label().text).toBe('Fruit');
		expect(group().attributes['aria-labelledby']).toBe(label().attributes.id);
		expect(group().attributes['aria-orientation']).toBe('horizontal');
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({
			copies: 2,
			options: describedFruits,
			description: 'Pick one',
			error: 'Required'
		});

		expect(elements.filter(has('role', 'radiogroup'))).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids.length).toBeGreaterThan(0);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('renders the description and error, linked to each radio, and a consumer aria-describedby after them', () => {
		const { group, radios, one } = renderOnServer({
			description: 'Pick one',
			error: 'Required',
			'aria-describedby': 'hint'
		});

		const description = one((element) => element.text === 'Pick one');
		const error = one((element) => element.text === 'Required');
		const ids = `${String(description.attributes.id)} ${String(error.attributes.id)} hint`;
		expect(attributeOf(radios(), 'aria-describedby')).toEqual([ids, ids, ids, ids]);
		expect(group().attributes).not.toHaveProperty('aria-describedby');
		expect(group().attributes['aria-invalid']).toBe('true');
	});

	it('carries required on a field of its own, and tells assistive technology', () => {
		const { group, submitted, required } = renderOnServer({ required: true, value: 'apple' });

		expect(group().attributes['aria-required']).toBe('true');
		expect(submitted().attributes).not.toHaveProperty('required');
		const [constraint] = required();
		expect(required()).toHaveLength(1);
		expect(constraint.attributes).toMatchObject({ tabindex: '-1', 'aria-hidden': 'true' });
		expect(constraint.attributes).not.toHaveProperty('name');
		expect(constraint.attributes.value).toBe('checked');
	});

	it.each([
		['nothing is checked', undefined],
		['its value names no option', 'cherry']
	])('leaves the required field empty when %s', (_, value) => {
		const { required } = renderOnServer({ required: true, value });

		expect(required()[0].attributes.value ?? '').toBe('');
	});

	it('renders no required field without required', () => {
		const { group, required } = renderOnServer();

		expect(required()).toEqual([]);
		expect(group().attributes).not.toHaveProperty('aria-required');
	});

	it('ties its fields to the named form', () => {
		const { submitted, required, resetAnchor } = renderOnServer({ form: 'order', required: true });

		expect(submitted().attributes.form).toBe('order');
		expect(required()[0].attributes.form).toBe('order');
		expect(resetAnchor().attributes.form).toBe('order');
	});

	it('marks disabled radios and leaves them out of focus', () => {
		const { radios } = renderOnServer();

		expect(attributeOf(radios(), 'aria-disabled')).toEqual([
			undefined,
			undefined,
			'true',
			undefined
		]);
		expect(radios()[2].attributes).not.toHaveProperty('tabindex');
	});

	it('takes a disabled group out of focus and disables its fields', () => {
		const { group, radios, submitted, required } = renderOnServer({
			disabled: true,
			required: true,
			value: 'apple'
		});

		expect(group().attributes['aria-disabled']).toBe('true');
		expect(attributeOf(radios(), 'aria-disabled')).toEqual(['true', 'true', 'true', 'true']);
		expect(attributeOf(radios(), 'tabindex')).toEqual([undefined, undefined, undefined, undefined]);
		expect(submitted().attributes.disabled).toBeDefined();
		expect(required()[0].attributes.disabled).toBeDefined();
	});

	it('renders an option’s description and links it to its radio', () => {
		const options = describedFruits;
		const { radios, one } = renderOnServer({ options });

		const description = one((element) => element.text === 'Dried or fresh.');
		expect(attributeOf(radios(), 'aria-describedby')).toEqual([
			undefined,
			description.attributes.id,
			undefined,
			undefined
		]);
	});

	it('renders options through the option snippet', () => {
		const { elements } = renderOnServer({ withOption: true });

		expect(elements.filter((element) => element.name === 'strong').map(({ text }) => text)).toEqual(
			fruits.map(({ label }) => label)
		);
	});

	it('uses a consumer id for the group', () => {
		const { group } = renderOnServer({ id: 'fruit-group' });

		expect(group().attributes.id).toBe('fruit-group');
	});

	it('adds a consumer aria-labelledby after its label', () => {
		const { label, group } = renderOnServer({ 'aria-labelledby': 'season' });

		expect(group().attributes['aria-labelledby']).toBe(`${String(label().attributes.id)} season`);
	});

	it('puts other attributes on the group only', () => {
		const { group, submitted } = renderOnServer({ title: 'Pick', 'data-test': 'fruit' });

		expect(group().attributes).toMatchObject({ title: 'Pick', 'data-test': 'fruit' });
		expect(submitted().attributes).not.toHaveProperty('data-test');
	});
});

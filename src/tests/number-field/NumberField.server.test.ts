import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import NumberFieldFixture from '../fixtures/NumberFieldFixture.svelte';
import {
	has,
	hasClass,
	hiddenIn,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof NumberFieldFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(NumberFieldFixture, { props }).body);

const fieldIn = (elements: ServerElement[]) => one(elements, has('role', 'spinbutton'));
const buttonsIn = (elements: ServerElement[]) => elements.filter(isTag('button'));

describe('NumberField on the server', () => {
	it('renders an empty spinbutton named by its label, with no bounds or buttons', () => {
		const elements = renderElements();
		const input = fieldIn(elements);
		const label = one(elements, isTag('label'));

		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Quantity');
		expect(input.attributes).toMatchObject({ type: 'text', value: '', inputmode: 'text' });
		for (const attribute of [
			'name',
			'aria-valuenow',
			'aria-valuemin',
			'aria-valuemax',
			'required',
			'disabled',
			'readonly',
			'aria-invalid',
			'aria-describedby'
		]) {
			expect(input.attributes).not.toHaveProperty(attribute);
		}
		expect(buttonsIn(elements)).toEqual([]);
	});

	it('renders its value in the input and announces it within its range', () => {
		const input = fieldIn(renderElements({ value: 4, min: 1, max: 9 }));

		expect(input.attributes).toMatchObject({
			value: '4',
			'aria-valuenow': '4',
			'aria-valuemin': '1',
			'aria-valuemax': '9'
		});
	});

	it('renders a value outside its range as it is, marked invalid', () => {
		const input = fieldIn(renderElements({ value: 50, min: 1, max: 9 }));

		expect(input.attributes).toMatchObject({ value: '50', 'aria-invalid': 'true' });
	});

	it('announces the last step that fits as its max', () => {
		expect(fieldIn(renderElements({ min: 0, max: 10, step: 3 })).attributes['aria-valuemax']).toBe(
			'9'
		);
	});

	it('asks phones for the keyboard its range needs', () => {
		expect(fieldIn(renderElements({ min: 0, step: 1 })).attributes.inputmode).toBe('numeric');
		expect(fieldIn(renderElements({ min: 0 })).attributes.inputmode).toBe('decimal');
		expect(fieldIn(renderElements({ inputmode: 'decimal' })).attributes.inputmode).toBe('decimal');
	});

	it('renders the buttons it has labels for, out of the tab order, controlling the input', () => {
		const elements = renderElements({ decrementLabel: 'Fewer', incrementLabel: 'More' });
		const [decrement, increment] = buttonsIn(elements);
		const inputId = fieldIn(elements).attributes.id;

		expect(decrement.attributes).toMatchObject({
			type: 'button',
			tabindex: '-1',
			'aria-label': 'Fewer',
			'aria-controls': inputId
		});
		expect(increment.attributes).toMatchObject({
			type: 'button',
			tabindex: '-1',
			'aria-label': 'More',
			'aria-controls': inputId
		});
		expect(buttonsIn(renderElements({ incrementLabel: 'More' }))).toHaveLength(1);
	});

	it('disables the button that would move past a bound', () => {
		const labels = { decrementLabel: 'Fewer', incrementLabel: 'More' };
		const [atMinDecrement, atMinIncrement] = buttonsIn(
			renderElements({ ...labels, value: 1, min: 1, max: 9 })
		);
		const [atMaxDecrement, atMaxIncrement] = buttonsIn(
			renderElements({ ...labels, value: 9, min: 1, max: 9 })
		);

		expect(atMinDecrement.attributes).toHaveProperty('disabled');
		expect(atMinIncrement.attributes).not.toHaveProperty('disabled');
		expect(atMaxDecrement.attributes).not.toHaveProperty('disabled');
		expect(atMaxIncrement.attributes).toHaveProperty('disabled');
	});

	it('submits its value under its name, through a hidden input, to the form it names', () => {
		const elements = renderElements({ value: 4, name: 'quantity', form: 'order' });

		expect(hiddenIn(elements).attributes).toMatchObject({
			name: 'quantity',
			form: 'order',
			value: '4'
		});
		expect(hiddenIn(elements).attributes).not.toHaveProperty('disabled');
		expect(fieldIn(elements).attributes).toMatchObject({ form: 'order' });
	});

	it('submits an empty value as an empty string', () => {
		expect(hiddenIn(renderElements({ name: 'quantity' })).attributes.value).toBe('');
	});

	it('renders a disabled field, submitting nothing, with its buttons disabled', () => {
		const elements = renderElements({
			value: 4,
			disabled: true,
			name: 'quantity',
			incrementLabel: 'More'
		});

		expect(fieldIn(elements).attributes).toHaveProperty('disabled');
		expect(hiddenIn(elements).attributes).toHaveProperty('disabled');
		expect(one(elements, isTag('button')).attributes).toHaveProperty('disabled');
	});

	it('renders a read-only field with its buttons disabled', () => {
		const elements = renderElements({ value: 4, readonly: true, incrementLabel: 'More' });

		expect(fieldIn(elements).attributes).toHaveProperty('readonly');
		expect(one(elements, isTag('button')).attributes).toHaveProperty('disabled');
	});

	it('renders a required field', () => {
		expect(fieldIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'Up to nine per order.',
			error: 'Enter a quantity.',
			'aria-describedby': 'stock'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('Up to nine per order.');
		expect(error.text).toBe('Enter a quantity.');
		expect(fieldIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id} stock`,
			'aria-invalid': 'true'
		});
	});

	it('uses a consumer id for the input, and points the label and buttons at it', () => {
		const elements = renderElements({ id: 'quantity', incrementLabel: 'More' });

		expect(fieldIn(elements).attributes.id).toBe('quantity');
		expect(one(elements, isTag('label')).attributes.for).toBe('quantity');
		expect(one(elements, isTag('button')).attributes['aria-controls']).toBe('quantity');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(has('role', 'spinbutton'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

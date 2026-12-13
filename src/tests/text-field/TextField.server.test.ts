import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TextFieldFixture from '../fixtures/TextFieldFixture.svelte';
import {
	has,
	hasClass,
	hiddenIn,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof TextFieldFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(TextFieldFixture, { props }).body);

const fieldIn = (elements: ServerElement[]) =>
	one(elements, (element) => isTag('input')(element) && !has('type', 'hidden')(element));

describe('TextField on the server', () => {
	it('renders an empty text input named by its label', () => {
		const elements = renderElements();
		const input = fieldIn(elements);
		const label = one(elements, isTag('label'));

		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Email');
		expect(input.attributes).toMatchObject({ type: 'text', value: '' });
		expect(input.attributes).not.toHaveProperty('role');
		expect(input.attributes).not.toHaveProperty('required');
		expect(input.attributes).not.toHaveProperty('disabled');
		expect(input.attributes).not.toHaveProperty('aria-invalid');
		expect(input.attributes).not.toHaveProperty('aria-describedby');
	});

	it('renders its value in the input', () => {
		expect(fieldIn(renderElements({ value: 'ada@example.com' })).attributes.value).toBe(
			'ada@example.com'
		);
	});

	it('renders the input type it is given', () => {
		expect(fieldIn(renderElements({ type: 'email' })).attributes.type).toBe('email');
	});

	it('submits its value under its name to the form it names', () => {
		const elements = renderElements({ value: 'ada@example.com', name: 'email', form: 'signup' });

		expect(hiddenIn(elements).attributes).toMatchObject({
			name: 'email',
			form: 'signup',
			value: 'ada@example.com'
		});
		expect(hiddenIn(elements).attributes).not.toHaveProperty('disabled');
		expect(fieldIn(elements).attributes).toMatchObject({ form: 'signup' });
		expect(fieldIn(elements).attributes).not.toHaveProperty('name');
	});

	it('submits a password from the input itself, with no hidden copy', () => {
		const elements = renderElements({ type: 'password', name: 'password', form: 'signup' });

		expect(fieldIn(elements).attributes).toMatchObject({ name: 'password', form: 'signup' });
		expect(elements.filter(has('type', 'hidden'))).toEqual([]);
	});

	it('submits an empty value as an empty string', () => {
		expect(hiddenIn(renderElements({ name: 'email' })).attributes.value).toBe('');
	});

	it('renders a disabled field, submitting nothing', () => {
		const elements = renderElements({ value: 'ada@example.com', disabled: true, name: 'email' });

		expect(fieldIn(elements).attributes).toHaveProperty('disabled');
		expect(hiddenIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders a required field', () => {
		expect(fieldIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'We never share it.',
			error: 'Enter an email address.'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('We never share it.');
		expect(error.text).toBe('Enter an email address.');
		expect(fieldIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'We never share it.',
			error: 'Enter an email address.',
			'aria-describedby': 'privacy'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(fieldIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} privacy`
		);
	});

	it('uses a consumer id for the input, and points the label at it', () => {
		const elements = renderElements({ id: 'email' });

		expect(fieldIn(elements).attributes.id).toBe('email');
		expect(one(elements, isTag('label')).attributes.for).toBe('email');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(has('type', 'text'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

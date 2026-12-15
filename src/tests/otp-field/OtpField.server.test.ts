import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import OtpFieldFixture from '../fixtures/OtpFieldFixture.svelte';
import {
	hasClass,
	isTag,
	one,
	serverElements,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof OtpFieldFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(OtpFieldFixture, { props }).body);

const inputIn = (elements: ServerElement[]) => one(elements, isTag('input'));

const slotsIn = (elements: ServerElement[]) => texts(elements.filter(hasClass('slot')));

describe('OtpField on the server', () => {
	it('renders an empty one-time code input named by its label, with six empty boxes', () => {
		const elements = renderElements();
		const input = inputIn(elements);
		const label = one(elements, isTag('label'));

		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Code');
		expect(input.attributes).toMatchObject({
			type: 'text',
			inputmode: 'numeric',
			autocomplete: 'one-time-code',
			value: ''
		});
		expect(input.attributes).not.toHaveProperty('role');
		expect(input.attributes).not.toHaveProperty('required');
		expect(input.attributes).not.toHaveProperty('disabled');
		expect(input.attributes).not.toHaveProperty('aria-invalid');
		expect(input.attributes).not.toHaveProperty('aria-describedby');
		expect(slotsIn(elements)).toEqual(['', '', '', '', '', '']);
		expect(one(elements, hasClass('slots')).attributes['aria-hidden']).toBe('true');
		expect(elements.filter(hasClass('caret'))).toEqual([]);
	});

	it('renders its value in the input and the boxes', () => {
		const elements = renderElements({ value: '4821' });

		expect(inputIn(elements).attributes.value).toBe('4821');
		expect(slotsIn(elements)).toEqual(['4', '8', '2', '1', '', '']);
	});

	it('renders a box per character of a code of another length', () => {
		expect(slotsIn(renderElements({ length: 4 }))).toEqual(['', '', '', '']);
	});

	it('asks for a keyboard with letters when alphanumeric', () => {
		expect(inputIn(renderElements({ characters: 'alphanumeric' })).attributes.inputmode).toBe(
			'text'
		);
	});

	it('submits its value under its name to the form it names, with no hidden copy', () => {
		const elements = renderElements({ value: '482913', name: 'code', form: 'sign-in' });

		expect(elements.filter(isTag('input'))).toHaveLength(1);
		expect(inputIn(elements).attributes).toMatchObject({
			name: 'code',
			form: 'sign-in',
			value: '482913'
		});
	});

	it('renders a disabled field, submitting nothing', () => {
		const attributes = inputIn(renderElements({ disabled: true, name: 'code' })).attributes;

		expect(attributes).toMatchObject({ name: 'code' });
		expect(attributes).toHaveProperty('disabled');
	});

	it('renders a required field', () => {
		expect(inputIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'We texted it to you.',
			error: 'That code has expired.'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('We texted it to you.');
		expect(error.text).toBe('That code has expired.');
		expect(inputIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'We texted it to you.',
			error: 'That code has expired.',
			'aria-describedby': 'resend'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(inputIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} resend`
		);
	});

	it('uses a consumer id for the input, and points the label at it', () => {
		const elements = renderElements({ id: 'sms-code' });

		expect(inputIn(elements).attributes.id).toBe('sms-code');
		expect(one(elements, isTag('label')).attributes.for).toBe('sms-code');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(isTag('input'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

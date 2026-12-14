import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PasswordFieldFixture from '../fixtures/PasswordFieldFixture.svelte';
import {
	has,
	hasClass,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof PasswordFieldFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(PasswordFieldFixture, { props }).body);

const fieldIn = (elements: ServerElement[]) => one(elements, isTag('input'));

const buttonsIn = (elements: ServerElement[]) => elements.filter(isTag('button'));

describe('PasswordField on the server', () => {
	it('renders an empty password input named by its label', () => {
		const elements = renderElements();
		const input = fieldIn(elements);
		const label = one(elements, isTag('label'));

		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Password');
		expect(input.attributes).toMatchObject({
			type: 'password',
			value: '',
			autocomplete: 'current-password',
			spellcheck: 'false',
			autocapitalize: 'none',
			autocorrect: 'off'
		});
		expect(input.attributes).not.toHaveProperty('role');
		expect(input.attributes).not.toHaveProperty('required');
		expect(input.attributes).not.toHaveProperty('disabled');
		expect(input.attributes).not.toHaveProperty('aria-invalid');
		expect(input.attributes).not.toHaveProperty('aria-describedby');
	});

	it('renders the autocomplete it is given', () => {
		expect(fieldIn(renderElements({ autocomplete: 'new-password' })).attributes.autocomplete).toBe(
			'new-password'
		);
	});

	it('renders a show button only with a show label', () => {
		expect(buttonsIn(renderElements())).toEqual([]);

		const elements = renderElements({ showLabel: 'Show password' });
		const [button] = buttonsIn(elements);
		expect(button.attributes).toMatchObject({
			type: 'button',
			'aria-label': 'Show password',
			'aria-pressed': 'false',
			'aria-controls': fieldIn(elements).attributes.id
		});
		expect(button.attributes).not.toHaveProperty('tabindex');
	});

	it('renders a shown password as text, with the button pressed', () => {
		const elements = renderElements({ visible: true, showLabel: 'Show password' });

		expect(fieldIn(elements).attributes.type).toBe('text');
		expect(buttonsIn(elements)[0].attributes['aria-pressed']).toBe('true');
	});

	it('submits its value under its name to the form it names, with no hidden copy', () => {
		const elements = renderElements({ value: 'hunter22', name: 'password', form: 'account' });

		expect(fieldIn(elements).attributes).toMatchObject({
			name: 'password',
			form: 'account',
			value: 'hunter22'
		});
		expect(elements.filter(has('type', 'hidden'))).toEqual([]);
	});

	it('renders a disabled field and show button, submitting nothing', () => {
		const elements = renderElements({
			value: 'hunter22',
			disabled: true,
			name: 'password',
			showLabel: 'Show password'
		});

		expect(fieldIn(elements).attributes).toHaveProperty('disabled');
		expect(buttonsIn(elements)[0].attributes).toHaveProperty('disabled');
	});

	it('renders a required field', () => {
		expect(fieldIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'At least 12 characters.',
			error: 'That password is too short.'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('At least 12 characters.');
		expect(error.text).toBe('That password is too short.');
		expect(fieldIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'At least 12 characters.',
			error: 'That password is too short.',
			'aria-describedby': 'tips'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(fieldIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} tips`
		);
	});

	it('uses a consumer id for the input, and points the label and show button at it', () => {
		const elements = renderElements({ id: 'account-password', showLabel: 'Show password' });

		expect(fieldIn(elements).attributes.id).toBe('account-password');
		expect(one(elements, isTag('label')).attributes.for).toBe('account-password');
		expect(buttonsIn(elements)[0].attributes['aria-controls']).toBe('account-password');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(isTag('input'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

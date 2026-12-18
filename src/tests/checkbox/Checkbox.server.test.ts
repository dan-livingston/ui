import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CheckboxFixture from '../fixtures/CheckboxFixture.svelte';
import {
	has,
	hasClass,
	hiddenIn,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof CheckboxFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(CheckboxFixture, { props }).body);

const checkboxIn = (elements: ServerElement[]) => one(elements, has('type', 'checkbox'));
const boxIn = (elements: ServerElement[]) => one(elements, hasClass('box'));

describe('Checkbox on the server', () => {
	it('renders an unchecked checkbox named by its label', () => {
		const elements = renderElements();
		const input = checkboxIn(elements);
		const label = one(elements, hasClass('label'));

		expect(input.attributes).toMatchObject({ 'aria-labelledby': label.attributes.id });
		expect(input.attributes).not.toHaveProperty('role');
		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Subscribe');
		expect(label.attributes).not.toHaveProperty('data-ui-visually-hidden');
		expect(input.attributes).not.toHaveProperty('checked');
		expect(input.attributes).not.toHaveProperty('disabled');
		expect(input.attributes).not.toHaveProperty('aria-invalid');
		expect(boxIn(elements).attributes.class).not.toMatch(/\bmixed\b/);
	});

	it('hides a label from sight that still names the checkbox', () => {
		const elements = renderElements({ labelHidden: true });
		const label = one(elements, hasClass('label'));

		expect(label.attributes).toHaveProperty('data-ui-visually-hidden');
		expect(label.text).toBe('Subscribe');
		expect(checkboxIn(elements).attributes['aria-labelledby']).toBe(label.attributes.id);
		expect(one(elements, hasClass('checkbox')).attributes.class).toMatch(/\blabel-hidden\b/);
	});

	it('renders a checked checkbox', () => {
		expect(checkboxIn(renderElements({ checked: true })).attributes).toHaveProperty('checked');
	});

	it('draws an indeterminate checkbox as mixed before hydrating', () => {
		expect(boxIn(renderElements({ indeterminate: true })).attributes.class).toMatch(/\bmixed\b/);
	});

	it('submits its value under its name to the form it names while on', () => {
		const elements = renderElements({ checked: true, name: 'news', form: 'signup' });

		expect(hiddenIn(elements).attributes).toMatchObject({
			name: 'news',
			form: 'signup',
			value: 'on'
		});
		expect(hiddenIn(elements).attributes).not.toHaveProperty('disabled');
		expect(checkboxIn(elements).attributes).toMatchObject({ form: 'signup' });
		expect(checkboxIn(elements).attributes).not.toHaveProperty('name');
	});

	it('submits a custom value', () => {
		const elements = renderElements({ checked: true, name: 'news', value: 'yes' });

		expect(hiddenIn(elements).attributes.value).toBe('yes');
	});

	it('submits nothing while off', () => {
		expect(hiddenIn(renderElements({ name: 'news' })).attributes).toHaveProperty('disabled');
	});

	it('renders a disabled checkbox, submitting nothing', () => {
		const elements = renderElements({ checked: true, disabled: true, name: 'news' });

		expect(checkboxIn(elements).attributes).toHaveProperty('disabled');
		expect(hiddenIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders a required checkbox', () => {
		expect(checkboxIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'Sent once a month.',
			error: 'Check this to continue.'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('Sent once a month.');
		expect(error.text).toBe('Check this to continue.');
		expect(checkboxIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('names the checkbox by its label, then a consumer aria-labelledby', () => {
		const elements = renderElements({ 'aria-labelledby': 'list' });
		const label = one(elements, hasClass('label'));

		expect(checkboxIn(elements).attributes['aria-labelledby']).toBe(`${label.attributes.id} list`);
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'Sent once a month.',
			error: 'Check this to continue.',
			'aria-describedby': 'privacy'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(checkboxIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} privacy`
		);
	});

	it('uses a consumer id for the input, and points the label at it', () => {
		const elements = renderElements({ id: 'news' });

		expect(checkboxIn(elements).attributes.id).toBe('news');
		expect(one(elements, hasClass('label')).attributes.for).toBe('news');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(has('type', 'checkbox'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SearchFieldFixture from '../fixtures/SearchFieldFixture.svelte';
import {
	has,
	hasClass,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof SearchFieldFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(SearchFieldFixture, { props }).body);

const fieldIn = (elements: ServerElement[]) => one(elements, has('role', 'searchbox'));

const buttonsIn = (elements: ServerElement[]) => elements.filter(isTag('button'));

describe('SearchField on the server', () => {
	it('renders an empty searchbox named by its label', () => {
		const elements = renderElements();
		const input = fieldIn(elements);
		const label = one(elements, isTag('label'));

		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Search');
		expect(label.attributes).not.toHaveProperty('data-ui-visually-hidden');
		expect(input.name).toBe('input');
		expect(input.attributes).toMatchObject({ type: 'text', role: 'searchbox', value: '' });
		expect(input.attributes).not.toHaveProperty('required');
		expect(input.attributes).not.toHaveProperty('disabled');
		expect(input.attributes).not.toHaveProperty('readonly');
		expect(input.attributes).not.toHaveProperty('aria-invalid');
		expect(input.attributes).not.toHaveProperty('aria-describedby');
	});

	it('hides a label from sight that still names the searchbox', () => {
		const elements = renderElements({ labelHidden: true });
		const label = one(elements, isTag('label'));

		expect(label.attributes).toHaveProperty('data-ui-visually-hidden');
		expect(label.text).toBe('Search');
		expect(label.attributes.for).toBe(fieldIn(elements).attributes.id);
	});

	it('renders its value in the input', () => {
		expect(fieldIn(renderElements({ value: 'tea' })).attributes.value).toBe('tea');
	});

	it('renders a clear button while it holds text and has a clear label', () => {
		expect(buttonsIn(renderElements({ clearLabel: 'Clear search' }))).toEqual([]);
		expect(buttonsIn(renderElements({ value: 'tea' }))).toEqual([]);

		const [button] = buttonsIn(renderElements({ value: 'tea', clearLabel: 'Clear search' }));
		expect(button.attributes).toMatchObject({
			type: 'button',
			tabindex: '-1',
			'aria-label': 'Clear search'
		});
	});

	it('renders no clear button while disabled or read-only', () => {
		const props = { value: 'tea', clearLabel: 'Clear search' };

		expect(buttonsIn(renderElements({ ...props, disabled: true }))).toEqual([]);
		expect(buttonsIn(renderElements({ ...props, readonly: true }))).toEqual([]);
		expect(fieldIn(renderElements({ ...props, readonly: true })).attributes).toHaveProperty(
			'readonly'
		);
	});

	it('submits its value under its name to the form it names, with no hidden copy', () => {
		const elements = renderElements({ value: 'tea', name: 'q', form: 'shop' });

		expect(fieldIn(elements).attributes).toMatchObject({ name: 'q', form: 'shop', value: 'tea' });
		expect(fieldIn(elements).attributes).not.toHaveProperty('disabled');
		expect(elements.filter(has('type', 'hidden'))).toEqual([]);
	});

	it('renders a disabled field, submitting nothing', () => {
		const elements = renderElements({ value: 'tea', disabled: true, name: 'q' });

		expect(fieldIn(elements).attributes).toMatchObject({ name: 'q' });
		expect(fieldIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders a required field', () => {
		expect(fieldIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'Searches every shop.',
			error: 'Enter at least two letters.'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('Searches every shop.');
		expect(error.text).toBe('Enter at least two letters.');
		expect(fieldIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'Searches every shop.',
			error: 'Enter at least two letters.',
			'aria-describedby': 'tips'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(fieldIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} tips`
		);
	});

	it('uses a consumer id for the input, and points the label at it', () => {
		const elements = renderElements({ id: 'site-search' });

		expect(fieldIn(elements).attributes.id).toBe('site-search');
		expect(one(elements, isTag('label')).attributes.for).toBe('site-search');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(has('role', 'searchbox'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

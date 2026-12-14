import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TextAreaFixture from '../fixtures/TextAreaFixture.svelte';
import {
	hasClass,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof TextAreaFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(TextAreaFixture, { props }).body);

const fieldIn = (elements: ServerElement[]) => one(elements, isTag('textarea'));

describe('TextArea on the server', () => {
	it('renders an empty textarea named by its label', () => {
		const elements = renderElements();
		const textarea = fieldIn(elements);
		const label = one(elements, isTag('label'));

		expect(label.attributes.for).toBe(textarea.attributes.id);
		expect(label.text).toBe('Message');
		expect(textarea.text).toBe('');
		expect(textarea.attributes).not.toHaveProperty('role');
		expect(textarea.attributes).not.toHaveProperty('required');
		expect(textarea.attributes).not.toHaveProperty('disabled');
		expect(textarea.attributes).not.toHaveProperty('aria-invalid');
		expect(textarea.attributes).not.toHaveProperty('aria-describedby');
	});

	it('renders its value, across lines, in the textarea', () => {
		expect(fieldIn(renderElements({ value: 'Dear Ada,\nThanks!' })).text).toBe(
			'Dear Ada,\nThanks!'
		);
	});

	it('doubles a leading line break, which the HTML parser drops after the start tag', () => {
		expect(fieldIn(renderElements({ value: '\nThanks!' })).text).toBe('\n\nThanks!');
	});

	it('submits its value under its name to the form it names, with no hidden copy', () => {
		const elements = renderElements({ value: 'Hi', name: 'message', form: 'contact' });

		expect(fieldIn(elements).attributes).toMatchObject({ name: 'message', form: 'contact' });
		expect(fieldIn(elements).text).toBe('Hi');
		expect(fieldIn(elements).attributes).not.toHaveProperty('disabled');
		expect(elements.filter(isTag('input'))).toEqual([]);
	});

	it('renders a disabled field, submitting nothing', () => {
		const elements = renderElements({ value: 'Hi', disabled: true, name: 'message' });

		expect(fieldIn(elements).attributes).toMatchObject({ name: 'message' });
		expect(fieldIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders a required field', () => {
		expect(fieldIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'We reply within a day.',
			error: 'Write a message.'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('We reply within a day.');
		expect(error.text).toBe('Write a message.');
		expect(fieldIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'We reply within a day.',
			error: 'Write a message.',
			'aria-describedby': 'tone'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(fieldIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} tone`
		);
	});

	it('uses a consumer id for the textarea, and points the label at it', () => {
		const elements = renderElements({ id: 'note' });

		expect(fieldIn(elements).attributes.id).toBe('note');
		expect(one(elements, isTag('label')).attributes.for).toBe('note');
	});

	it('gives two instances distinct ids', () => {
		const textareas = renderElements({ copies: 2 }).filter(isTag('textarea'));

		expect(textareas).toHaveLength(2);
		expect(textareas[0].attributes.id).not.toBe(textareas[1].attributes.id);
	});
});

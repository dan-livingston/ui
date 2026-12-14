import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TimeFieldFixture from '../fixtures/TimeFieldFixture.svelte';
import {
	has,
	hasClass,
	hiddenIn,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof TimeFieldFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(TimeFieldFixture, { props }).body);

const fieldIn = (elements: ServerElement[]) => one(elements, has('role', 'spinbutton'));

describe('TimeField on the server', () => {
	it('renders an empty spinbutton named by its label, with no bounds', () => {
		const elements = renderElements();
		const input = fieldIn(elements);
		const label = one(elements, isTag('label'));

		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Start');
		expect(input.attributes).toMatchObject({ type: 'text', value: '' });
		for (const attribute of [
			'name',
			'aria-valuenow',
			'aria-valuetext',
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
	});

	it('renders its value as its locale writes it, and announces it within its bounds', () => {
		const input = fieldIn(renderElements({ value: '14:30', min: '09:00', max: '17:00' }));

		expect(input.attributes).toMatchObject({
			value: '2:30 PM',
			'aria-valuenow': String(14 * 60 + 30),
			'aria-valuetext': '2:30 PM',
			'aria-valuemin': String(9 * 60),
			'aria-valuemax': String(17 * 60)
		});
	});

	it('renders its value on the clock of its locale', () => {
		const input = fieldIn(renderElements({ value: '14:30', locale: 'de' }));

		expect(input.attributes).toMatchObject({ value: '14:30', 'aria-valuetext': '14:30' });
	});

	it('announces the last step that fits as its max', () => {
		const input = fieldIn(renderElements({ min: '09:00', max: '17:50', step: 15 }));

		expect(input.attributes['aria-valuemax']).toBe(String(17 * 60 + 45));
	});

	it('renders a value outside its bounds as it is, marked invalid', () => {
		const input = fieldIn(renderElements({ value: '20:00', min: '09:00', max: '17:00' }));

		expect(input.attributes).toMatchObject({ value: '8:00 PM', 'aria-invalid': 'true' });
	});

	it('renders a value in another form as empty', () => {
		const elements = renderElements({ value: '2:30 PM', name: 'start' });

		expect(fieldIn(elements).attributes.value).toBe('');
		expect(fieldIn(elements).attributes).not.toHaveProperty('aria-valuenow');
		expect(hiddenIn(elements).attributes.value).toBe('');
	});

	it('submits its value under its name, through a hidden input, to the form it names', () => {
		const elements = renderElements({ value: '14:30', name: 'start', form: 'booking' });

		expect(hiddenIn(elements).attributes).toMatchObject({
			name: 'start',
			form: 'booking',
			value: '14:30'
		});
		expect(hiddenIn(elements).attributes).not.toHaveProperty('disabled');
		expect(fieldIn(elements).attributes).toMatchObject({ form: 'booking' });
	});

	it('submits an empty value as an empty string', () => {
		expect(hiddenIn(renderElements({ name: 'start' })).attributes.value).toBe('');
	});

	it('renders a disabled field, submitting nothing', () => {
		const elements = renderElements({ value: '14:30', disabled: true, name: 'start' });

		expect(fieldIn(elements).attributes).toHaveProperty('disabled');
		expect(hiddenIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders a read-only field', () => {
		expect(fieldIn(renderElements({ value: '14:30', readonly: true })).attributes).toHaveProperty(
			'readonly'
		);
	});

	it('renders a required field', () => {
		expect(fieldIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({
			description: 'Doors open at nine.',
			error: 'Choose a time.',
			'aria-describedby': 'hours'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('Doors open at nine.');
		expect(error.text).toBe('Choose a time.');
		expect(fieldIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id} hours`,
			'aria-invalid': 'true'
		});
	});

	it('uses a consumer id for the input, and points the label at it', () => {
		const elements = renderElements({ id: 'start' });

		expect(fieldIn(elements).attributes.id).toBe('start');
		expect(one(elements, isTag('label')).attributes.for).toBe('start');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(has('role', 'spinbutton'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

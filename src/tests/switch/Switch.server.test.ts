import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SwitchFixture from '../fixtures/SwitchFixture.svelte';
import { has, hasClass, one, serverElements, type ServerElement } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof SwitchFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(SwitchFixture, { props }).body);

const switchIn = (elements: ServerElement[]) => one(elements, has('role', 'switch'));
const hiddenIn = (elements: ServerElement[]) => one(elements, has('type', 'hidden'));

describe('Switch on the server', () => {
	it('renders an off switch named by its label', () => {
		const elements = renderElements();
		const input = switchIn(elements);
		const label = one(elements, hasClass('label'));

		expect(input.attributes).toMatchObject({
			type: 'checkbox',
			'aria-labelledby': label.attributes.id
		});
		expect(label.attributes.for).toBe(input.attributes.id);
		expect(label.text).toBe('Wi-Fi');
		expect(input.attributes).not.toHaveProperty('checked');
		expect(input.attributes).not.toHaveProperty('disabled');
		expect(input.attributes).not.toHaveProperty('aria-invalid');
	});

	it('renders a checked switch', () => {
		expect(switchIn(renderElements({ checked: true })).attributes).toHaveProperty('checked');
	});

	it('submits its value under its name to the form it names while on', () => {
		const elements = renderElements({ checked: true, name: 'wifi', form: 'settings' });

		expect(hiddenIn(elements).attributes).toMatchObject({
			name: 'wifi',
			form: 'settings',
			value: 'on'
		});
		expect(hiddenIn(elements).attributes).not.toHaveProperty('disabled');
		expect(switchIn(elements).attributes).toMatchObject({ form: 'settings' });
		expect(switchIn(elements).attributes).not.toHaveProperty('name');
	});

	it('submits a custom value', () => {
		const elements = renderElements({ checked: true, name: 'wifi', value: 'yes' });

		expect(hiddenIn(elements).attributes.value).toBe('yes');
	});

	it('submits nothing while off', () => {
		expect(hiddenIn(renderElements({ name: 'wifi' })).attributes).toHaveProperty('disabled');
	});

	it('renders a disabled switch, submitting nothing', () => {
		const elements = renderElements({ checked: true, disabled: true, name: 'wifi' });

		expect(switchIn(elements).attributes).toHaveProperty('disabled');
		expect(hiddenIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders a required switch', () => {
		expect(switchIn(renderElements({ required: true })).attributes).toHaveProperty('required');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({ description: 'Uses more battery.', error: 'Turn it on.' });
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('Uses more battery.');
		expect(error.text).toBe('Turn it on.');
		expect(switchIn(elements).attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('names the switch by its label, then a consumer aria-labelledby', () => {
		const elements = renderElements({ 'aria-labelledby': 'device' });
		const label = one(elements, hasClass('label'));

		expect(switchIn(elements).attributes['aria-labelledby']).toBe(`${label.attributes.id} device`);
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'Uses more battery.',
			error: 'Turn it on.',
			'aria-describedby': 'saver'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(switchIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} saver`
		);
	});

	it('uses a consumer id for the input, and points the label at it', () => {
		const elements = renderElements({ id: 'wifi' });

		expect(switchIn(elements).attributes.id).toBe('wifi');
		expect(one(elements, hasClass('label')).attributes.for).toBe('wifi');
	});

	it('gives two instances distinct ids', () => {
		const inputs = renderElements({ copies: 2 }).filter(has('role', 'switch'));

		expect(inputs).toHaveLength(2);
		expect(inputs[0].attributes.id).not.toBe(inputs[1].attributes.id);
	});
});

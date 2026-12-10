import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SliderFixture from '../fixtures/SliderFixture.svelte';
import { has, hasClass, one, serverElements, type ServerElement } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof SliderFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(SliderFixture, { props }).body);

const thumbIn = (elements: ServerElement[]) => one(elements, has('role', 'slider'));
const fillIn = (elements: ServerElement[]) => one(elements, hasClass('fill'));
const hiddenIn = (elements: ServerElement[]) => one(elements, has('type', 'hidden'));

describe('Slider on the server', () => {
	it('renders a focusable slider halfway along the default range, named by its label', () => {
		const elements = renderElements();
		const thumb = thumbIn(elements);
		const label = one(elements, hasClass('label'));

		expect(thumb.attributes).toMatchObject({
			tabindex: '0',
			'aria-valuenow': '50',
			'aria-valuemin': '0',
			'aria-valuemax': '100',
			'aria-orientation': 'horizontal',
			'aria-labelledby': label.attributes.id,
			style: 'inset-inline-start: 50%;'
		});
		expect(label.text).toBe('Volume');
		expect(thumb.attributes).not.toHaveProperty('aria-valuetext');
		expect(thumb.attributes).not.toHaveProperty('aria-disabled');
		expect(elements.filter(hasClass('value'))).toEqual([]);
		expect(fillIn(elements).attributes.style).toBe('inline-size: 50%;');
	});

	it('renders a value snapped to its step within a custom range', () => {
		const elements = renderElements({ value: 23, min: 10, max: 30, step: 5 });

		expect(thumbIn(elements).attributes).toMatchObject({
			'aria-valuenow': '25',
			'aria-valuemin': '10',
			'aria-valuemax': '30'
		});
		expect(fillIn(elements).attributes.style).toBe('inline-size: 75%;');
		expect(hiddenIn(elements).attributes.value).toBe('25');
	});

	it('renders the value text and announces it', () => {
		const elements = renderElements({ value: 30, withValueText: true });

		expect(thumbIn(elements).attributes['aria-valuetext']).toBe('30%');
		expect(one(elements, hasClass('value')).text).toBe('30%');
	});

	it('renders a vertical slider filling up from the bottom', () => {
		const elements = renderElements({ value: 30, orientation: 'vertical' });

		expect(thumbIn(elements).attributes).toMatchObject({
			'aria-orientation': 'vertical',
			style: 'inset-block-end: 30%;'
		});
		expect(fillIn(elements).attributes.style).toBe('block-size: 30%;');
	});

	it('submits its value under its name, to the form it names', () => {
		const hidden = hiddenIn(renderElements({ value: 30, name: 'volume', form: 'settings' }));

		expect(hidden.attributes).toMatchObject({ name: 'volume', form: 'settings', value: '30' });
		expect(hidden.attributes).not.toHaveProperty('disabled');
	});

	it('renders a disabled slider out of the tab order, submitting nothing', () => {
		const elements = renderElements({ disabled: true, name: 'volume' });

		expect(thumbIn(elements).attributes['aria-disabled']).toBe('true');
		expect(thumbIn(elements).attributes).not.toHaveProperty('tabindex');
		expect(hiddenIn(elements).attributes).toHaveProperty('disabled');
	});

	it('renders the description and error and links them', () => {
		const elements = renderElements({ description: 'Applies to alerts.', error: 'Too loud.' });
		const thumb = thumbIn(elements);
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(description.text).toBe('Applies to alerts.');
		expect(error.text).toBe('Too loud.');
		expect(thumb.attributes).toMatchObject({
			'aria-describedby': `${description.attributes.id} ${error.attributes.id}`,
			'aria-invalid': 'true'
		});
	});

	it('names the thumb by its label, then a consumer aria-labelledby', () => {
		const elements = renderElements({ 'aria-labelledby': 'device' });
		const label = one(elements, hasClass('label'));

		expect(thumbIn(elements).attributes['aria-labelledby']).toBe(`${label.attributes.id} device`);
	});

	it('links a consumer aria-describedby after the description and error', () => {
		const elements = renderElements({
			description: 'Applies to alerts.',
			error: 'Too loud.',
			'aria-describedby': 'quiet'
		});
		const description = one(elements, hasClass('description'));
		const error = one(elements, hasClass('error'));

		expect(thumbIn(elements).attributes['aria-describedby']).toBe(
			`${description.attributes.id} ${error.attributes.id} quiet`
		);
	});

	it('uses a consumer id for the thumb', () => {
		expect(thumbIn(renderElements({ id: 'volume' })).attributes.id).toBe('volume');
	});

	it('gives two instances distinct ids', () => {
		const labels = renderElements({ copies: 2 }).filter(hasClass('label'));

		expect(labels).toHaveLength(2);
		expect(labels[0].attributes.id).not.toBe(labels[1].attributes.id);
	});
});

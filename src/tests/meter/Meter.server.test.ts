import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MeterFixture from '../fixtures/MeterFixture.svelte';
import { has, hasClass, one, serverElements, type ServerElement } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof MeterFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(MeterFixture, { props }).body);

const meterIn = (elements: ServerElement[]) => one(elements, has('role', 'meter'));

const fillIn = (elements: ServerElement[]) => one(elements, hasClass('fill'));

describe('Meter on the server', () => {
	it('renders a meter with its value, the default range and a partial bar', () => {
		const elements = renderElements();
		const meter = meterIn(elements);

		expect(meter.attributes).toMatchObject({
			'aria-valuenow': '40',
			'aria-valuemin': '0',
			'aria-valuemax': '100'
		});
		expect(meter.attributes).not.toHaveProperty('aria-valuetext');
		expect(meter.attributes).not.toHaveProperty('aria-labelledby');
		expect(elements.filter(hasClass('label'))).toEqual([]);
		expect(elements.filter(hasClass('value'))).toEqual([]);
		expect(fillIn(elements).attributes.style).toBe('inline-size: 40%;');
	});

	it('renders a custom range, clamping the value into it', () => {
		const elements = renderElements({ value: 50, min: 10, max: 30 });

		expect(meterIn(elements).attributes).toMatchObject({
			'aria-valuenow': '30',
			'aria-valuemin': '10',
			'aria-valuemax': '30'
		});
		expect(fillIn(elements).attributes.style).toBe('inline-size: 100%;');
	});

	it('raises a max below min to min, announcing the corrected range', () => {
		const elements = renderElements({ value: 5, min: 10, max: 0 });

		expect(meterIn(elements).attributes).toMatchObject({
			'aria-valuenow': '10',
			'aria-valuemin': '10',
			'aria-valuemax': '10'
		});
		expect(fillIn(elements).attributes.style).toBe('inline-size: 0%;');
	});

	it('renders the default range in place of bounds that are not numbers', () => {
		const elements = renderElements({ min: NaN, max: NaN });

		expect(meterIn(elements).attributes).toMatchObject({
			'aria-valuenow': '40',
			'aria-valuemin': '0',
			'aria-valuemax': '100'
		});
		expect(fillIn(elements).attributes.style).toBe('inline-size: 40%;');
	});

	it('renders the label and names the meter with it', () => {
		const elements = renderElements({ label: 'Storage' });
		const meter = meterIn(elements);
		const label = one(elements, hasClass('label'));

		expect(label.text).toBe('Storage');
		expect(meter.attributes['aria-labelledby']).toBe(label.attributes.id);
	});

	it('renders the value text and announces it', () => {
		const elements = renderElements({ valueText: '40 GB of 100 GB' });

		expect(meterIn(elements).attributes['aria-valuetext']).toBe('40 GB of 100 GB');
		expect(one(elements, hasClass('value')).text).toBe('40 GB of 100 GB');
	});

	it('links the label to a consumer id', () => {
		const meter = meterIn(renderElements({ id: 'disk', label: 'Storage' }));

		expect(meter.attributes).toMatchObject({ id: 'disk', 'aria-labelledby': 'disk-label' });
	});

	it('names the meter by its label, then a consumer aria-labelledby', () => {
		const elements = renderElements({ label: 'Storage', 'aria-labelledby': 'device' });
		const label = one(elements, hasClass('label'));

		expect(meterIn(elements).attributes['aria-labelledby']).toBe(`${label.attributes.id} device`);
	});

	it('gives two instances distinct ids', () => {
		const labels = renderElements({ copies: 2, label: 'Storage' }).filter(hasClass('label'));

		expect(labels).toHaveLength(2);
		expect(labels[0].attributes.id).not.toBe(labels[1].attributes.id);
	});

	it('puts other attributes on the meter', () => {
		const meter = meterIn(renderElements({ 'aria-label': 'Battery', 'data-test': 'battery' }));

		expect(meter.attributes).toMatchObject({ 'aria-label': 'Battery', 'data-test': 'battery' });
	});
});

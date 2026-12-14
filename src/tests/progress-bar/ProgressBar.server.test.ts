import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ProgressBarFixture from '../fixtures/ProgressBarFixture.svelte';
import { has, hasClass, one, serverElements, type ServerElement } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof ProgressBarFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(ProgressBarFixture, { props }).body);

const barIn = (elements: ServerElement[]) => one(elements, has('role', 'progressbar'));

const fillIn = (elements: ServerElement[]) => one(elements, hasClass('fill'));

describe('ProgressBar on the server', () => {
	it('renders a progress bar with its value, the default range and a partial bar', () => {
		const elements = renderElements({ value: 40 });
		const bar = barIn(elements);

		expect(bar.attributes).toMatchObject({
			'aria-valuenow': '40',
			'aria-valuemin': '0',
			'aria-valuemax': '100'
		});
		expect(bar.attributes).not.toHaveProperty('aria-valuetext');
		expect(bar.attributes).not.toHaveProperty('aria-labelledby');
		expect(elements.filter(hasClass('label'))).toEqual([]);
		expect(elements.filter(hasClass('value'))).toEqual([]);
		expect(fillIn(elements).attributes.style).toBe('inline-size: 40%;');
		expect(fillIn(elements).attributes.class).not.toContain('indeterminate');
	});

	it('renders indeterminate progress without a value', () => {
		const elements = renderElements();
		const bar = barIn(elements);

		expect(bar.attributes).not.toHaveProperty('aria-valuenow');
		expect(bar.attributes).toMatchObject({ 'aria-valuemin': '0', 'aria-valuemax': '100' });
		expect(fillIn(elements).attributes.class).toContain('indeterminate');
		expect(fillIn(elements).attributes).not.toHaveProperty('style');
	});

	it('renders indeterminate progress for a value that is not a number', () => {
		const elements = renderElements({ value: NaN });

		expect(barIn(elements).attributes).not.toHaveProperty('aria-valuenow');
		expect(fillIn(elements).attributes.class).toContain('indeterminate');
	});

	it('renders a custom range, clamping the value into it', () => {
		const elements = renderElements({ value: 50, min: 10, max: 30 });

		expect(barIn(elements).attributes).toMatchObject({
			'aria-valuenow': '30',
			'aria-valuemin': '10',
			'aria-valuemax': '30'
		});
		expect(fillIn(elements).attributes.style).toBe('inline-size: 100%;');
	});

	it('raises a max below min to min, announcing the corrected range', () => {
		const elements = renderElements({ value: 5, min: 10, max: 0 });

		expect(barIn(elements).attributes).toMatchObject({
			'aria-valuenow': '10',
			'aria-valuemin': '10',
			'aria-valuemax': '10'
		});
		expect(fillIn(elements).attributes.style).toBe('inline-size: 0%;');
	});

	it('renders the default range in place of bounds that are not numbers', () => {
		const elements = renderElements({ value: 40, min: NaN, max: NaN });

		expect(barIn(elements).attributes).toMatchObject({
			'aria-valuenow': '40',
			'aria-valuemin': '0',
			'aria-valuemax': '100'
		});
		expect(fillIn(elements).attributes.style).toBe('inline-size: 40%;');
	});

	it('renders the label and names the bar with it', () => {
		const elements = renderElements({ label: 'Uploading' });
		const label = one(elements, hasClass('label'));

		expect(label.text).toBe('Uploading');
		expect(barIn(elements).attributes['aria-labelledby']).toBe(label.attributes.id);
	});

	it('renders the value text and announces it', () => {
		const elements = renderElements({ value: 3, max: 8, valueText: '3 of 8 files' });

		expect(barIn(elements).attributes['aria-valuetext']).toBe('3 of 8 files');
		expect(one(elements, hasClass('value')).text).toBe('3 of 8 files');
	});

	it('links the label to a consumer id', () => {
		const bar = barIn(renderElements({ id: 'upload', label: 'Uploading' }));

		expect(bar.attributes).toMatchObject({ id: 'upload', 'aria-labelledby': 'upload-label' });
	});

	it('names the bar by its label, then a consumer aria-labelledby', () => {
		const elements = renderElements({ label: 'Uploading', 'aria-labelledby': 'file' });
		const label = one(elements, hasClass('label'));

		expect(barIn(elements).attributes['aria-labelledby']).toBe(`${label.attributes.id} file`);
	});

	it('gives two instances distinct ids', () => {
		const labels = renderElements({ copies: 2, label: 'Uploading' }).filter(hasClass('label'));

		expect(labels).toHaveLength(2);
		expect(labels[0].attributes.id).not.toBe(labels[1].attributes.id);
	});

	it('puts other attributes on the bar', () => {
		const bar = barIn(renderElements({ 'aria-label': 'Upload', 'data-test': 'upload' }));

		expect(bar.attributes).toMatchObject({ 'aria-label': 'Upload', 'data-test': 'upload' });
	});
});

import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SpinnerFixture from '../fixtures/SpinnerFixture.svelte';
import { has, hasClass, one, serverElements, type ServerElement } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof SpinnerFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(SpinnerFixture, { props }).body);

const spinnerIn = (elements: ServerElement[]) => one(elements, has('role', 'progressbar'));

describe('Spinner on the server', () => {
	it('renders an indeterminate progress bar with a hidden ring', () => {
		const elements = renderElements({ 'aria-label': 'Loading' });
		const spinner = spinnerIn(elements);

		expect(spinner.attributes['aria-label']).toBe('Loading');
		expect(spinner.attributes).not.toHaveProperty('aria-valuenow');
		expect(spinner.attributes).not.toHaveProperty('aria-labelledby');
		expect(one(elements, hasClass('ring')).attributes['aria-hidden']).toBe('true');
		expect(elements.filter(hasClass('label'))).toEqual([]);
	});

	it('renders the label and names the spinner with it', () => {
		const elements = renderElements({ label: 'Loading' });
		const label = one(elements, hasClass('label'));

		expect(label.text).toBe('Loading');
		expect(spinnerIn(elements).attributes['aria-labelledby']).toBe(label.attributes.id);
	});

	it('links the label to a consumer id', () => {
		const spinner = spinnerIn(renderElements({ id: 'saving', label: 'Saving' }));

		expect(spinner.attributes).toMatchObject({ id: 'saving', 'aria-labelledby': 'saving-label' });
	});

	it('names the spinner by its label, then a consumer aria-labelledby', () => {
		const elements = renderElements({ label: 'Loading', 'aria-labelledby': 'inbox' });
		const label = one(elements, hasClass('label'));

		expect(spinnerIn(elements).attributes['aria-labelledby']).toBe(`${label.attributes.id} inbox`);
	});

	it('gives two instances distinct ids', () => {
		const labels = renderElements({ copies: 2, label: 'Loading' }).filter(hasClass('label'));

		expect(labels).toHaveLength(2);
		expect(labels[0].attributes.id).not.toBe(labels[1].attributes.id);
	});

	it('puts other attributes on the spinner', () => {
		const spinner = spinnerIn(renderElements({ 'aria-label': 'Loading', 'data-test': 'inbox' }));

		expect(spinner.attributes).toMatchObject({ 'aria-label': 'Loading', 'data-test': 'inbox' });
	});
});

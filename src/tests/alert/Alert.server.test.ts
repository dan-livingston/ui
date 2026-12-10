import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AlertFixture from '../fixtures/AlertFixture.svelte';
import {
	has,
	hasAttribute,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof AlertFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(AlertFixture, { props }).body);

const alertIn = (elements: ServerElement[]) => one(elements, has('role', 'alert'));

describe('Alert on the server', () => {
	it('renders an alert holding its message', () => {
		const elements = renderElements();

		expect(elements).toHaveLength(1);
		expect(alertIn(elements).text).toBe('Your session expires in two minutes.');
	});

	it('renders an empty alert while there is no message', () => {
		expect(alertIn(renderElements({ message: '' })).text).toBe('');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(has('role', 'alert'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the alert', () => {
		const alert = alertIn(renderElements({ 'aria-describedby': 'help', 'data-test': 'expiry' }));

		expect(alert.attributes).toMatchObject({ 'aria-describedby': 'help', 'data-test': 'expiry' });
	});
});

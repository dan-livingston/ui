import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ToastFixture from '../fixtures/ToastFixture.svelte';
import {
	has,
	hasAttribute,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';
import { saved, sent } from '../fixtures/toasts.js';

type FixtureProps = ComponentProps<typeof ToastFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(ToastFixture, { props: { label: 'Notifications', ...props } }).body);

const regionIn = (elements: ServerElement[]) => one(elements, has('role', 'region'));
const toastsIn = (elements: ServerElement[]) =>
	elements.filter(isTag('li')).map(({ text }) => text.trim());

describe('Toast on the server', () => {
	it('renders a named region in a manual popover, holding an empty live list', () => {
		const elements = renderElements();

		expect(regionIn(elements).attributes).toMatchObject({
			'aria-label': 'Notifications',
			popover: 'manual'
		});
		expect(one(elements, isTag('ol')).attributes).toMatchObject({
			'aria-live': 'polite',
			tabindex: '-1'
		});
		expect(toastsIn(elements)).toEqual([]);
	});

	it('renders each toast’s message in order', () => {
		expect(toastsIn(renderElements({ toasts: [saved, sent] }))).toEqual([
			'Draft saved.',
			'Message sent.'
		]);
	});

	it('renders a dismiss button in each toast only when given its label', () => {
		expect(renderElements({ toasts: [saved, sent] }).filter(isTag('button'))).toEqual([]);

		const buttons = renderElements({ toasts: [saved, sent], dismissLabel: 'Dismiss' }).filter(
			isTag('button')
		);
		expect(buttons).toHaveLength(2);
		for (const button of buttons)
			expect(button.attributes).toMatchObject({ type: 'button', 'aria-label': 'Dismiss' });
	});

	it('renders each toast through the toast snippet', () => {
		const elements = renderElements({ toasts: [saved], withToast: true });

		expect(one(elements, isTag('strong')).text).toBe('Draft saved.');
		expect(one(elements, isTag('button')).text).toBe('Undo');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ toasts: [saved], dismissLabel: 'Dismiss', copies: 2 });

		expect(elements.filter(has('role', 'region'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the region', () => {
		const region = regionIn(renderElements({ 'aria-describedby': 'help', 'data-test': 'notes' }));

		expect(region.attributes).toMatchObject({ 'aria-describedby': 'help', 'data-test': 'notes' });
	});
});

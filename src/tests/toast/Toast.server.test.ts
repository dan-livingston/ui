import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ToastFixture from '../fixtures/ToastFixture.svelte';
import {
	has,
	hasAttribute,
	hasClass,
	isTag,
	one,
	serverElements,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';
import { saved, sent, toned } from '../fixtures/toasts.js';

type FixtureProps = ComponentProps<typeof ToastFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(
		render(ToastFixture, { props: { label: 'Notifications', dismissLabel: 'Dismiss', ...props } })
			.body
	);

const regionIn = (elements: ServerElement[]) => one(elements, has('role', 'region'));
const toastsIn = (elements: ServerElement[]) => texts(elements.filter(isTag('li')));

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

	it('marks each toast with its variant, neutral unless set, and an icon for each tone but neutral', () => {
		const elements = renderElements({ toasts: [saved, ...toned.slice(1)] });
		const items = elements.filter(isTag('li'));

		expect(items.map((item) => item.attributes['data-variant'])).toEqual([
			'neutral',
			'success',
			'warning',
			'danger'
		]);
		const icons = elements.filter(hasClass('tone'));
		expect(icons).toHaveLength(3);
		expect(icons.every(has('aria-hidden', 'true'))).toBe(true);
	});

	it('renders a dismiss button in each toast, named by its label', () => {
		const buttons = renderElements({ toasts: [saved, sent] }).filter(isTag('button'));
		expect(buttons).toHaveLength(2);
		for (const button of buttons)
			expect(button.attributes).toMatchObject({ type: 'button', 'aria-label': 'Dismiss' });
	});

	it('renders each toast through the toast snippet', () => {
		const elements = renderElements({ toasts: [saved], withToast: true });

		expect(one(elements, isTag('strong')).text).toBe('Draft saved.');
		expect(one(elements, (element) => element.text === 'Undo').name).toBe('button');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ toasts: [saved], copies: 2 });

		expect(elements.filter(has('role', 'region'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the region', () => {
		const region = regionIn(renderElements({ 'aria-describedby': 'help', 'data-test': 'notes' }));

		expect(region.attributes).toMatchObject({ 'aria-describedby': 'help', 'data-test': 'notes' });
	});
});

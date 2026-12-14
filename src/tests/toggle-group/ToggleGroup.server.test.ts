import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ToggleGroupFixture from '../fixtures/ToggleGroupFixture.svelte';
import { planets } from '../fixtures/planets.js';
import {
	ariaLabels,
	has,
	hasAttribute,
	isTag,
	one,
	serverElements,
	texts,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof ToggleGroupFixture>> = {}) {
	const { body } = render(ToggleGroupFixture, {
		props: { label: 'Planets', items: planets, ...props }
	});
	const elements = serverElements(body);

	return {
		elements,
		group: () => one(elements, has('role', 'toolbar')),
		buttons: () => elements.filter(isTag('button'))
	};
}

const pressedLabels = (buttons: ServerElement[]) =>
	texts(buttons.filter(has('aria-pressed', 'true')));

describe('ToggleGroup on the server', () => {
	it('renders a named group of toggle buttons that do not submit, none pressed', () => {
		const { group, buttons } = renderOnServer();

		expect(group().attributes).toMatchObject({
			'aria-label': 'Planets',
			'aria-orientation': 'horizontal'
		});
		expect(texts(buttons())).toEqual(planets.map(({ label }) => label));
		expect(
			buttons().map(({ attributes }) => [attributes.type, attributes['aria-pressed']])
		).toEqual(planets.map(() => ['button', 'false']));
	});

	it('presses the item the value names', () => {
		const { buttons } = renderOnServer({ value: ['venus'] });

		expect(pressedLabels(buttons())).toEqual(['Venus']);
	});

	it('presses only the first item the value names unless multiple', () => {
		const { buttons } = renderOnServer({ value: ['mars', 'mercury'] });

		expect(pressedLabels(buttons())).toEqual(['Mercury']);
	});

	it('presses every item the value names when multiple', () => {
		const { buttons } = renderOnServer({ value: ['mars', 'mercury'], multiple: true });

		expect(pressedLabels(buttons())).toEqual(['Mercury', 'Mars']);
	});

	it('puts only the first pressed item in the tab order', () => {
		const { buttons } = renderOnServer({ value: ['venus'] });

		expect(buttons().map((button) => button.attributes.tabindex)).toEqual(['-1', '0', '-1', '-1']);
	});

	it('disables a disabled item', () => {
		const { buttons } = renderOnServer();

		expect(texts(buttons().filter(hasAttribute('disabled')))).toEqual(['Earth']);
	});

	it('disables every item when disabled', () => {
		const { buttons } = renderOnServer({ disabled: true, value: ['mercury'] });

		expect(buttons().filter(hasAttribute('disabled'))).toHaveLength(planets.length);
	});

	it('names the group by a visible label through aria-labelledby', () => {
		const { group } = renderOnServer({ label: undefined, 'aria-labelledby': 'style-heading' });

		expect(group().attributes['aria-labelledby']).toBe('style-heading');
		expect(group().attributes).not.toHaveProperty('aria-label');
	});

	it('exposes a vertical orientation', () => {
		const { group } = renderOnServer({ orientation: 'vertical' });

		expect(group().attributes['aria-orientation']).toBe('vertical');
	});

	it('renders items through the item snippet, named by their labels', () => {
		const { elements, buttons } = renderOnServer({ withItem: true });

		expect(texts(elements.filter(isTag('strong')))).toEqual(planets.map(({ label }) => label));
		expect(ariaLabels(buttons())).toEqual(planets.map(({ label }) => label));
	});

	it('gives two instances no ids that could collide', () => {
		const { elements } = renderOnServer({ copies: 2 });

		expect(elements.filter(has('role', 'toolbar'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the group', () => {
		const { group } = renderOnServer({ id: 'text-style', 'data-test': 'styles' });

		expect(group().attributes).toMatchObject({ id: 'text-style', 'data-test': 'styles' });
	});
});

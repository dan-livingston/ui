import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import CarouselFixture from '../fixtures/CarouselFixture.svelte';
import { slides } from '../fixtures/slides.js';
import {
	has,
	hasAttribute,
	isTag,
	one,
	serverElements,
	shownPanels
} from '../fixtures/server-html.js';

const rotation = { interval: 5000, startLabel: 'Start rotation', stopLabel: 'Stop rotation' };

function renderOnServer(props: Partial<ComponentProps<typeof CarouselFixture>> = {}) {
	const { body } = render(CarouselFixture, {
		props: {
			label: 'Landscapes',
			roleDescription: 'carousel',
			slideRoleDescription: 'slide',
			slides,
			previousLabel: 'Previous slide',
			nextLabel: 'Next slide',
			...props
		}
	});
	const elements = serverElements(body);

	return {
		elements,
		carousel: () => one(elements, has('role', 'region')),
		slidesElement: () => one(elements, hasAttribute('aria-live')),
		slideElements: () =>
			elements.filter(
				(element) => has('role', 'group')(element) || has('role', 'tabpanel')(element)
			),
		buttons: () => elements.filter(isTag('button')).filter((button) => !button.attributes.role),
		tabs: () => elements.filter(has('role', 'tab'))
	};
}

const labels = (elements: { attributes: Record<string, string | true> }[]) =>
	elements.map(({ attributes }) => attributes['aria-label']);

describe('Carousel on the server', () => {
	it('renders a named carousel of named slides, the first shown', () => {
		const { carousel, slideElements } = renderOnServer();

		expect(carousel().attributes).toMatchObject({
			'aria-label': 'Landscapes',
			'aria-roledescription': 'carousel'
		});
		expect(slideElements().map(({ attributes }) => attributes.role)).toEqual(
			slides.map(() => 'group')
		);
		expect(labels(slideElements())).toEqual(slides.map(({ label }) => label));
		expect(slideElements().map(({ attributes }) => attributes['aria-roledescription'])).toEqual(
			slides.map(() => 'slide')
		);
		expect(shownPanels(slideElements())).toEqual(['Mountains slide']);
	});

	it('shows the slide the value names', () => {
		const { slideElements } = renderOnServer({ value: 'forests' });

		expect(shownPanels(slideElements())).toEqual(['Forests slide']);
	});

	it('renders previous and next buttons that control the slides and do not submit', () => {
		const { buttons, slidesElement } = renderOnServer();

		expect(labels(buttons())).toEqual(['Previous slide', 'Next slide']);
		for (const button of buttons()) {
			expect(button.attributes).toMatchObject({
				type: 'button',
				'aria-controls': slidesElement().attributes.id
			});
		}
		expect(slidesElement().attributes['aria-live']).toBe('polite');
	});

	it('renders a rotation control first, labelled to stop, with the slides not live', () => {
		const { buttons, slidesElement } = renderOnServer({ rotation });

		expect(labels(buttons())).toEqual(['Stop rotation', 'Previous slide', 'Next slide']);
		expect(slidesElement().attributes['aria-live']).toBe('off');
	});

	it('renders a named tablist of tabs controlling slides that become tab panels', () => {
		const { elements, tabs, slideElements } = renderOnServer({
			pickerLabel: 'Choose a slide',
			value: 'lakes'
		});

		expect(one(elements, has('role', 'tablist')).attributes['aria-label']).toBe('Choose a slide');
		expect(labels(tabs())).toEqual(slides.map(({ label }) => label));
		expect(tabs().map(({ attributes }) => attributes['aria-selected'])).toEqual([
			'false',
			'true',
			'false'
		]);
		expect(tabs().map(({ attributes }) => attributes.tabindex)).toEqual(['-1', '0', '-1']);
		tabs().forEach((tab, index) => {
			expect(tab.attributes['aria-controls']).toBe(slideElements()[index].attributes.id);
			expect(slideElements()[index].attributes.role).toBe('tabpanel');
			expect(slideElements()[index].attributes['aria-labelledby']).toBe(tab.attributes.id);
			expect(slideElements()[index].attributes).not.toHaveProperty('aria-label');
			expect(slideElements()[index].attributes).not.toHaveProperty('aria-roledescription');
		});
	});

	it('names the carousel by a visible label through aria-labelledby', () => {
		const { carousel } = renderOnServer({
			label: undefined,
			'aria-labelledby': 'landscapes-heading'
		});

		expect(carousel().attributes['aria-labelledby']).toBe('landscapes-heading');
		expect(carousel().attributes).not.toHaveProperty('aria-label');
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2, pickerLabel: 'Choose a slide' });

		expect(elements.filter(has('role', 'region'))).toHaveLength(2);
		const ids = elements.flatMap(({ attributes }) =>
			typeof attributes.id === 'string' ? [attributes.id] : []
		);
		expect(ids).toHaveLength((1 + slides.length * 2) * 2);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the region', () => {
		const { carousel } = renderOnServer({ id: 'landscapes', 'data-test': 'landscapes' });

		expect(carousel().attributes).toMatchObject({ id: 'landscapes', 'data-test': 'landscapes' });
	});
});

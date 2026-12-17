import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ScrollRegionFixture from '../fixtures/ScrollRegionFixture.svelte';
import { hasAttribute, hasClass, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof ScrollRegionFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(ScrollRegionFixture, { props }).body);

describe('ScrollRegion on the server', () => {
	it('renders a scroller holding its content, with no tab stop, role or name before it mounts', () => {
		// Whether the content overflows is known only once it's laid out in the browser.
		const elements = renderElements({ 'aria-label': 'Planets', 'aria-labelledby': 'heading' });

		const [scroller, content] = elements;
		expect(scroller.name).toBe('div');
		expect(scroller.attributes.class).toContain('scroll-region');
		expect(scroller.attributes).not.toHaveProperty('tabindex');
		expect(scroller.attributes).not.toHaveProperty('role');
		expect(scroller.attributes).not.toHaveProperty('aria-label');
		expect(scroller.attributes).not.toHaveProperty('aria-labelledby');
		expect(content.text.trim()).toBe('Planets by distance from the Sun');
	});

	it('gives two instances no ids that could collide', () => {
		const elements = renderElements({ copies: 2 });

		expect(elements.filter(hasClass('scroll-region'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts class, style and other attributes on the scroller', () => {
		const scroller = one(
			renderElements({
				class: 'framed',
				style: 'max-block-size: 10rem',
				'data-test': 'planets',
				title: 'Planets'
			}),
			hasClass('scroll-region')
		);

		expect(scroller.attributes.class).toContain('framed');
		expect(scroller.attributes).toMatchObject({
			style: 'max-block-size: 10rem',
			'data-test': 'planets',
			title: 'Planets'
		});
	});
});

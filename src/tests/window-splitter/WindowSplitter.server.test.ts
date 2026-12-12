import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import WindowSplitterFixture from '../fixtures/WindowSplitterFixture.svelte';
import {
	byId,
	has,
	hasAttribute,
	hasClass,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

type FixtureProps = ComponentProps<typeof WindowSplitterFixture>;

const renderElements = (props: Partial<FixtureProps> = {}) =>
	serverElements(render(WindowSplitterFixture, { props }).body);

const splitterIn = (elements: ServerElement[]) => one(elements, has('role', 'separator'));
const rootIn = (elements: ServerElement[]) => one(elements, hasClass('window-splitter'));
const panesIn = (elements: ServerElement[]) => elements.filter(hasClass('pane'));

describe('WindowSplitter on the server', () => {
	it('renders a focusable vertical splitter between equal panes, controlling the first', () => {
		const elements = renderElements();
		const splitter = splitterIn(elements);
		const [primary, secondary] = panesIn(elements);

		expect(splitter.attributes).toMatchObject({
			tabindex: '0',
			'aria-label': 'Folders',
			'aria-valuenow': '50',
			'aria-valuemin': '0',
			'aria-valuemax': '100',
			'aria-orientation': 'vertical'
		});
		expect(byId(elements, splitter.attributes['aria-controls'])).toBe(primary);
		expect(primary.text.trim()).toBe('Inbox');
		expect(secondary.text.trim()).toBe('Lunch on Friday?');
		expect(rootIn(elements).attributes.style).toBe(
			'grid-template-columns: minmax(0, 50fr) auto minmax(0, 50fr);'
		);
		expect(panesIn(elements).filter(hasAttribute('inert'))).toEqual([]);
	});

	it('renders a value within a custom range', () => {
		const elements = renderElements({ value: 5, min: 20, max: 70 });

		expect(splitterIn(elements).attributes).toMatchObject({
			'aria-valuenow': '20',
			'aria-valuemin': '20',
			'aria-valuemax': '70'
		});
		expect(rootIn(elements).attributes.style).toBe(
			'grid-template-columns: minmax(0, 20fr) auto minmax(0, 80fr);'
		);
	});

	it('renders a horizontal splitter between stacked panes', () => {
		const elements = renderElements({ value: 30, orientation: 'horizontal' });

		expect(splitterIn(elements).attributes['aria-orientation']).toBe('horizontal');
		expect(rootIn(elements).attributes.style).toBe(
			'grid-template-rows: minmax(0, 30fr) auto minmax(0, 70fr);'
		);
	});

	it('makes a pane with no space inert', () => {
		const collapsed = panesIn(renderElements({ value: 0 }));
		expect(collapsed[0].attributes).toHaveProperty('inert');
		expect(collapsed[1].attributes).not.toHaveProperty('inert');

		const full = panesIn(renderElements({ value: 100 }));
		expect(full[0].attributes).not.toHaveProperty('inert');
		expect(full[1].attributes).toHaveProperty('inert');
	});

	it('keeps the consumer style on the root beside its tracks', () => {
		const elements = renderElements({ style: 'block-size: 10rem' });

		expect(rootIn(elements).attributes.style).toBe(
			'block-size: 10rem; grid-template-columns: minmax(0, 50fr) auto minmax(0, 50fr);'
		);
	});

	it('gives two instances distinct ids', () => {
		const splitters = renderElements({ copies: 2 }).filter(has('role', 'separator'));

		expect(splitters).toHaveLength(2);
		expect(splitters[0].attributes['aria-controls']).not.toBe(
			splitters[1].attributes['aria-controls']
		);
	});
});

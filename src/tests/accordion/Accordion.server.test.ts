import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AccordionFixture from '../fixtures/AccordionFixture.svelte';
import { planets } from '../fixtures/planets.js';
import { has, serverElements, shownPanels, type ServerElement } from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof AccordionFixture>> = {}) {
	const { body } = render(AccordionFixture, { props: { items: planets, ...props } });
	const elements = serverElements(body);

	return {
		elements,
		headings: () => elements.filter(({ name }) => /^h[1-6]$/.test(name)),
		headers: () => elements.filter(({ name }) => name === 'button'),
		panels: () => elements.filter(has('role', 'region'))
	};
}

/**
 * The label of the item an element renders. An element's text also holds the attribute values of
 * the elements inside it, so the label is found in it rather than read from it.
 */
const labelOf = ({ text }: ServerElement) =>
	planets.find(({ label }) => text.includes(label))?.label;

const expandedLabels = (headers: ServerElement[]) =>
	headers.filter(has('aria-expanded', 'true')).map(labelOf);

describe('Accordion on the server', () => {
	it('renders a level 3 heading per item holding a collapsed button, every panel hidden', () => {
		const { headings, headers, panels } = renderOnServer();

		expect(headings().map((heading) => [heading.name, labelOf(heading)])).toEqual(
			planets.map(({ label }) => ['h3', label])
		);
		expect(headers().map(({ attributes }) => attributes.type)).toEqual(planets.map(() => 'button'));
		expect(expandedLabels(headers())).toEqual([]);
		expect(shownPanels(panels())).toEqual([]);
		expect(panels()).toHaveLength(planets.length);
	});

	it('shows the panels the value expands', () => {
		const { headers, panels } = renderOnServer({ multiple: true, value: ['mars', 'mercury'] });

		expect(expandedLabels(headers())).toEqual(['Mercury', 'Mars']);
		expect(shownPanels(panels())).toEqual(['Mercury panel', 'Mars panel']);
	});

	it('shows only the first panel the value names unless multiple', () => {
		const { headers, panels } = renderOnServer({ value: ['mars', 'mercury'] });

		expect(expandedLabels(headers())).toEqual(['Mercury']);
		expect(shownPanels(panels())).toEqual(['Mercury panel']);
	});

	it('links each header and its panel both ways', () => {
		const { headers, panels } = renderOnServer();

		headers().forEach((header, index) => {
			const panel = panels()[index];
			expect(header.attributes['aria-controls']).toBe(panel.attributes.id);
			expect(panel.attributes['aria-labelledby']).toBe(header.attributes.id);
		});
	});

	it('renders plain panels, still linked from their headers, without regions', () => {
		const { elements, headers } = renderOnServer({ regions: false, value: ['venus'] });

		expect(elements.filter(has('role', 'region'))).toEqual([]);
		headers().forEach((header) => {
			const panel = elements.find(has('id', String(header.attributes['aria-controls'])))!;
			expect(panel.attributes).not.toHaveProperty('role');
			expect(panel.attributes).not.toHaveProperty('aria-labelledby');
		});
	});

	it('disables a disabled item’s header', () => {
		const { headers } = renderOnServer();

		expect(headers().filter((header) => 'disabled' in header.attributes)).toEqual([
			expect.objectContaining({ text: expect.stringContaining('Earth') as string })
		]);
	});

	it('marks the expanded header aria-disabled when it can’t collapse', () => {
		const { headers } = renderOnServer({ collapsible: false, value: ['venus'] });

		expect(headers().filter(has('aria-disabled', 'true')).map(labelOf)).toEqual(['Venus']);
	});

	it('renders headings of the level asked for', () => {
		const { headings } = renderOnServer({ headingLevel: 2 });

		expect(new Set(headings().map(({ name }) => name))).toEqual(new Set(['h2']));
	});

	it('renders headers through the header snippet', () => {
		const { elements } = renderOnServer({ withHeader: true });

		expect(elements.filter((element) => element.name === 'strong').map(({ text }) => text)).toEqual(
			planets.map(({ label }) => label)
		);
	});

	it('gives each instance its own IDs', () => {
		const { elements, headers } = renderOnServer({ copies: 2 });

		expect(headers()).toHaveLength(planets.length * 2);
		const ids = elements.flatMap(({ attributes }) =>
			typeof attributes.id === 'string' ? [attributes.id] : []
		);
		expect(ids).toHaveLength(planets.length * 4);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the root', () => {
		const { elements } = renderOnServer({ id: 'planets', 'data-test': 'planets' });

		expect(elements[0].attributes).toMatchObject({ id: 'planets', 'data-test': 'planets' });
		expect(String(elements[0].attributes.class)).toContain('accordion');
	});
});

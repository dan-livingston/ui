import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TabsFixture from '../fixtures/TabsFixture.svelte';
import { planets } from '../fixtures/planets.js';
import { has, one, serverElements, type ServerElement } from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof TabsFixture>> = {}) {
	const { body } = render(TabsFixture, { props: { label: 'Planets', tabs: planets, ...props } });
	const elements = serverElements(body);

	return {
		elements,
		tablist: () => one(elements, has('role', 'tablist')),
		tabs: () => elements.filter(has('role', 'tab')),
		panels: () => elements.filter(has('role', 'tabpanel'))
	};
}

const selectedLabels = (tabs: ServerElement[]) =>
	tabs.filter(has('aria-selected', 'true')).map(({ text }) => text.trim());

const shownPanels = (panels: ServerElement[]) =>
	panels.filter(({ attributes }) => !('hidden' in attributes)).map(({ text }) => text.trim());

describe('Tabs on the server', () => {
	it('renders a named tablist of tabs, the first selected and its panel shown', () => {
		const { tablist, tabs, panels } = renderOnServer();

		expect(tablist().attributes).toMatchObject({
			'aria-label': 'Planets',
			'aria-orientation': 'horizontal'
		});
		expect(tabs().map(({ text }) => text.trim())).toEqual(planets.map(({ label }) => label));
		expect(selectedLabels(tabs())).toEqual(['Mercury']);
		expect(shownPanels(panels())).toEqual(['Mercury panel']);
		expect(panels()).toHaveLength(planets.length);
	});

	it('selects the tab the value names', () => {
		const { tabs, panels } = renderOnServer({ value: 'mars' });

		expect(selectedLabels(tabs())).toEqual(['Mars']);
		expect(shownPanels(panels())).toEqual(['Mars panel']);
	});

	it('puts only the selected tab in the tab order', () => {
		const { tabs } = renderOnServer({ value: 'venus' });

		expect(tabs().map((tab) => tab.attributes.tabindex)).toEqual(['-1', '0', '-1', '-1']);
	});

	it('links each tab and its panel both ways', () => {
		const { tabs, panels } = renderOnServer();

		tabs().forEach((tab, index) => {
			const tabPanel = panels()[index];
			expect(tab.attributes['aria-controls']).toBe(tabPanel.attributes.id);
			expect(tabPanel.attributes['aria-labelledby']).toBe(tab.attributes.id);
			expect(tabPanel.attributes.tabindex).toBe('0');
		});
	});

	it('renders tabs as buttons that do not submit, disabling disabled ones', () => {
		const { tabs } = renderOnServer();

		expect(tabs().map(({ name, attributes }) => [name, attributes.type])).toEqual(
			planets.map(() => ['button', 'button'])
		);
		expect(tabs().filter((tab) => 'disabled' in tab.attributes)).toEqual([
			expect.objectContaining({ text: expect.stringContaining('Earth') as string })
		]);
	});

	it('names the tablist by a visible label through aria-labelledby', () => {
		const { tablist } = renderOnServer({ label: undefined, 'aria-labelledby': 'planets-heading' });

		expect(tablist().attributes['aria-labelledby']).toBe('planets-heading');
		expect(tablist().attributes).not.toHaveProperty('aria-label');
	});

	it('renders a vertical tablist', () => {
		const { tablist } = renderOnServer({ orientation: 'vertical' });

		expect(tablist().attributes['aria-orientation']).toBe('vertical');
	});

	it('renders tabs through the tab snippet', () => {
		const { elements } = renderOnServer({ withTab: true });

		expect(elements.filter((element) => element.name === 'strong').map(({ text }) => text)).toEqual(
			planets.map(({ label }) => label)
		);
	});

	it('gives each instance its own IDs', () => {
		const { elements } = renderOnServer({ copies: 2 });

		expect(elements.filter(has('role', 'tablist'))).toHaveLength(2);
		const ids = elements.flatMap(({ attributes }) =>
			typeof attributes.id === 'string' ? [attributes.id] : []
		);
		expect(ids).toHaveLength(planets.length * 4);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the tablist', () => {
		const { tablist } = renderOnServer({ id: 'planet-tabs', 'data-test': 'planets' });

		expect(tablist().attributes).toMatchObject({ id: 'planet-tabs', 'data-test': 'planets' });
	});
});

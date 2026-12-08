import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import TooltipFixture from '../fixtures/TooltipFixture.svelte';
import { has, one, serverElements } from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof TooltipFixture>> = {}) {
	const { body } = render(TooltipFixture, { props: { text: 'Copy to clipboard', ...props } });
	const elements = serverElements(body);

	return {
		elements,
		buttons: () => elements.filter((element) => element.name === 'button'),
		tooltips: () => elements.filter(has('role', 'tooltip'))
	};
}

describe('Tooltip on the server', () => {
	it('renders a closed tooltip holding its text, describing the trigger', () => {
		const { buttons, tooltips } = renderOnServer();
		const [button] = buttons();
		const tooltip = one(tooltips(), () => true);

		expect(tooltip.text.trim()).toBe('Copy to clipboard');
		expect(tooltip.attributes.popover).toBe('manual');
		expect(typeof tooltip.attributes.id).toBe('string');
		expect(button.attributes['aria-describedby']).toBe(tooltip.attributes.id);
		expect(button.text).toBe('Copy');
	});

	it('renders no tooltip without text', () => {
		const { buttons, tooltips } = renderOnServer({ text: '' });

		expect(tooltips()).toEqual([]);
		expect(buttons()[0].attributes).not.toHaveProperty('aria-describedby');
	});

	it('merges the trigger’s own description and style after its own', () => {
		const { buttons, tooltips } = renderOnServer({
			triggerDescribedBy: 'copy-hint',
			triggerStyle: 'margin: 0'
		});
		const { attributes } = buttons()[0];

		expect(attributes['aria-describedby']).toBe(`${tooltips()[0].attributes.id} copy-hint`);
		expect(attributes.style).toMatch(/^--popup-anchor-name: .+; margin: 0$/);
	});

	it('describes the trigger by a consumer id', () => {
		const { buttons, tooltips } = renderOnServer({ id: 'copy-tip' });

		expect(tooltips()[0].attributes.id).toBe('copy-tip');
		expect(buttons()[0].attributes['aria-describedby']).toBe('copy-tip');
	});

	it('links a library Button trigger to the tooltip and its anchor', () => {
		const { buttons, tooltips } = renderOnServer({ withButton: true });
		const [button] = buttons();

		expect(button.attributes['aria-describedby']).toBe(tooltips()[0].attributes.id);
		expect(button.attributes).toHaveProperty('data-ui-popup-anchor');
		expect(button.attributes.style).toContain('--popup-anchor-name');
	});

	it('gives each instance its own IDs', () => {
		const { buttons, tooltips } = renderOnServer({ copies: 2 });

		const ids = tooltips().map(({ attributes }) => attributes.id);
		expect(ids).toHaveLength(2);
		expect(new Set(ids).size).toBe(2);
		expect(buttons().map(({ attributes }) => attributes['aria-describedby'])).toEqual(ids);
	});

	it('puts other attributes on the tooltip', () => {
		const { tooltips } = renderOnServer({ 'data-test': 'tip', lang: 'en' });

		expect(tooltips()[0].attributes).toMatchObject({ 'data-test': 'tip', lang: 'en' });
	});
});

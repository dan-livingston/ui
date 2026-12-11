import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ToolbarFixture from '../fixtures/ToolbarFixture.svelte';
import { has, hasAttribute, one, serverElements } from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof ToolbarFixture>> = {}) {
	const { body } = render(ToolbarFixture, { props: { label: 'Formatting', ...props } });
	const elements = serverElements(body);
	return {
		elements,
		toolbar: () => one(elements, has('role', 'toolbar')),
		buttons: () => elements.filter((element) => element.name === 'button')
	};
}

describe('Toolbar on the server', () => {
	it('renders a named horizontal toolbar around its controls', () => {
		const { toolbar, buttons } = renderOnServer();

		expect(toolbar().attributes).toMatchObject({
			'aria-label': 'Formatting',
			'aria-orientation': 'horizontal'
		});
		expect(toolbar().text).toContain('Bold');
		expect(buttons().map(({ text }) => text.trim())).toEqual(['Bold', 'Italic', 'Underline']);
	});

	// The toolbar can only find its controls in the DOM, so it moves them out of the tab order once
	// it mounts; until then Tab still reaches every one.
	it('leaves every control in the tab order until it mounts', () => {
		const { buttons } = renderOnServer();

		expect(buttons().filter(hasAttribute('tabindex'))).toEqual([]);
	});

	it('renders a vertical toolbar', () => {
		const { toolbar } = renderOnServer({ orientation: 'vertical' });

		expect(toolbar().attributes['aria-orientation']).toBe('vertical');
	});

	it('names the toolbar by a visible label through aria-labelledby', () => {
		const { toolbar } = renderOnServer({ label: undefined, 'aria-labelledby': 'format-heading' });

		expect(toolbar().attributes['aria-labelledby']).toBe('format-heading');
		expect(toolbar().attributes).not.toHaveProperty('aria-label');
	});

	it('gives two instances no ids that could collide', () => {
		const { elements } = renderOnServer({ copies: 2 });

		expect(elements.filter(has('role', 'toolbar'))).toHaveLength(2);
		expect(elements.filter(hasAttribute('id'))).toEqual([]);
	});

	it('puts other attributes on the toolbar', () => {
		const { toolbar } = renderOnServer({ id: 'format-toolbar', 'data-test': 'format' });

		expect(toolbar().attributes).toMatchObject({ id: 'format-toolbar', 'data-test': 'format' });
	});
});

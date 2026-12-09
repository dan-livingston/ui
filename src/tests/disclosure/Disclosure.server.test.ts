import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DisclosureFixture from '../fixtures/DisclosureFixture.svelte';
import { has, one, serverElements, type ServerElement } from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof DisclosureFixture>>;

function renderOnServer(props: FixtureProps = {}) {
	const { body } = render(DisclosureFixture, { props });
	const elements = serverElements(body);
	const buttons = () => elements.filter((element) => element.name === 'button');
	const contentOf = (button: ServerElement) =>
		one(elements, has('id', String(button.attributes['aria-controls'])));
	return { elements, buttons, button: () => one(buttons(), () => true), contentOf };
}

describe('Disclosure on the server', () => {
	it('renders a collapsed button named by its summary, its content hidden', () => {
		const { button, contentOf } = renderOnServer();

		expect(button().text).toContain('Shipping');
		expect(button().attributes).toMatchObject({ type: 'button', 'aria-expanded': 'false' });
		const content = contentOf(button());
		expect(content.text.trim()).toBe('Ships within two days.');
		expect(content.attributes.hidden).toBeDefined();
	});

	it('renders an open disclosure expanded, its content shown', () => {
		const { button, contentOf } = renderOnServer({ open: true });

		expect(button().attributes['aria-expanded']).toBe('true');
		expect(contentOf(button()).attributes).not.toHaveProperty('hidden');
	});

	it('gives each instance its own content ID', () => {
		const { buttons, contentOf } = renderOnServer({ copies: 2 });

		const ids = buttons().map((button) => contentOf(button).attributes.id);
		expect(ids).toHaveLength(2);
		expect(new Set(ids).size).toBe(2);
	});

	it('puts other attributes on the button', () => {
		const { button } = renderOnServer({ id: 'shipping', 'data-test': 'shipping' });

		expect(button().attributes).toMatchObject({ id: 'shipping', 'data-test': 'shipping' });
	});
});

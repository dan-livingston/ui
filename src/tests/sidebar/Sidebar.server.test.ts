import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import SidebarFixture from '../fixtures/SidebarFixture.svelte';
import {
	byId as elementById,
	has,
	hasAttribute,
	one,
	serverElements
} from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof SidebarFixture>>;

function renderOnServer(props: FixtureProps = {}) {
	const { body } = render(SidebarFixture, { props });
	const elements = serverElements(body);
	const byId = (id: string | true | undefined) => elementById(elements, id);
	const toggles = () => elements.filter(hasAttribute('aria-expanded'));
	return { elements, byId, toggles, toggle: () => one(toggles(), () => true) };
}

describe('Sidebar on the server', () => {
	it('renders a collapsed toggle that opens the landmark as a popover, without scripting', () => {
		const { toggle, byId } = renderOnServer();

		expect(toggle().name).toBe('button');
		expect(toggle().attributes.type).toBe('button');
		expect(toggle().text.trim()).toBe('Menu');
		expect(toggle().attributes['aria-expanded']).toBe('false');
		const panel = byId(toggle().attributes['aria-controls']);
		expect(toggle().attributes.popovertarget).toBe(panel.attributes.id);
		expect(panel.name).toBe('nav');
		expect(panel.attributes.popover).toBe('auto');
		expect(panel.text).toContain('Inbox');
	});

	it('renders an aside for the complementary landmark', () => {
		const { toggle, byId } = renderOnServer({ landmark: 'complementary' });

		expect(byId(toggle().attributes['aria-controls']).name).toBe('aside');
	});

	it('renders an open drawer’s toggle expanded', () => {
		const { toggle } = renderOnServer({ open: true });

		expect(toggle().attributes['aria-expanded']).toBe('true');
	});

	it('renders a close button that hides the drawer only when given its label', () => {
		const { elements, toggle } = renderOnServer({ closeLabel: 'Close' });
		const close = one(elements, has('aria-label', 'Close'));
		expect(close.name).toBe('button');
		expect(close.attributes.type).toBe('button');
		expect(close.attributes.popovertarget).toBe(toggle().attributes['aria-controls']);
		expect(close.attributes.popovertargetaction).toBe('hide');

		expect(renderOnServer().elements.some(has('aria-label', 'Close'))).toBe(false);
	});

	it('gives each instance its own landmark ID', () => {
		const { toggles } = renderOnServer({ copies: 2 });

		const ids = toggles().map((toggle) => toggle.attributes['aria-controls']);
		expect(ids).toHaveLength(2);
		expect(new Set(ids).size).toBe(2);
	});

	it('puts other attributes on the landmark, and points the toggle at a consumer id', () => {
		const { toggle, byId } = renderOnServer({
			id: 'mail-folders',
			'aria-label': 'Folders',
			'data-test': 'folders'
		});

		expect(toggle().attributes['aria-controls']).toBe('mail-folders');
		expect(toggle().attributes.popovertarget).toBe('mail-folders');
		expect(byId('mail-folders').attributes).toMatchObject({
			'aria-label': 'Folders',
			'data-test': 'folders'
		});
	});
});

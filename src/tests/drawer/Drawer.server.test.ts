import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DrawerFixture from '../fixtures/DrawerFixture.svelte';
import {
	byId as elementById,
	has,
	hasClass,
	one,
	serverElements
} from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof DrawerFixture>>;

function renderOnServer(props: FixtureProps = {}) {
	const { body } = render(DrawerFixture, { props });
	const elements = serverElements(body);
	const drawers = () => elements.filter((element) => element.name === 'dialog');
	const byId = (id: string | true | undefined) => elementById(elements, id);
	return { elements, drawers, drawer: () => one(drawers(), () => true), byId };
}

describe('Drawer on the server', () => {
	it('renders a closed modal dialog labelled by its heading', () => {
		const { drawer, byId } = renderOnServer();

		expect(drawer().attributes).not.toHaveProperty('open');
		expect(drawer().attributes['aria-modal']).toBe('true');
		const heading = byId(drawer().attributes['aria-labelledby']);
		expect(heading.name).toBe('h2');
		expect(heading.text.trim()).toBe('Filters');
		expect(drawer().text).toContain('Show only unread messages.');
	});

	// The browser opens a modal only from script, so an open drawer renders closed until it hydrates.
	it('renders an open drawer closed, to open once it hydrates', () => {
		const { drawer } = renderOnServer({ open: true });

		expect(drawer().attributes).not.toHaveProperty('open');
	});

	it.each(['start', 'end', 'top', 'bottom'] as const)(
		'renders the %s side’s placement before it hydrates',
		(side) => {
			expect(hasClass(side)(renderOnServer({ side }).drawer())).toBe(true);
		}
	);

	it('renders at the end side by default', () => {
		expect(hasClass('end')(renderOnServer().drawer())).toBe(true);
	});

	it('links its description, and renders none without one', () => {
		const described = renderOnServer({ description: 'Applies to every folder.' });
		const description = described.byId(described.drawer().attributes['aria-describedby']);
		expect(description.text).toBe('Applies to every folder.');

		expect(renderOnServer().drawer().attributes).not.toHaveProperty('aria-describedby');
	});

	it('links a consumer aria-describedby after its description', () => {
		const { drawer, byId } = renderOnServer({
			description: 'Applies to every folder.',
			'aria-describedby': 'note'
		});

		const [own, consumer] = String(drawer().attributes['aria-describedby']).split(' ');
		expect(byId(own).text).toBe('Applies to every folder.');
		expect(consumer).toBe('note');
	});

	it('renders a close button only when given its label', () => {
		const withLabel = renderOnServer({ closeLabel: 'Close' });
		const close = one(withLabel.elements, has('aria-label', 'Close'));
		expect(close.name).toBe('button');
		expect(close.attributes.type).toBe('button');

		expect(renderOnServer().elements.some(has('aria-label', 'Close'))).toBe(false);
	});

	it('gives each instance its own heading and description IDs', () => {
		const { drawers } = renderOnServer({ copies: 2, description: 'Applies to every folder.' });

		const ids = drawers().flatMap((drawer) => [
			drawer.attributes['aria-labelledby'],
			drawer.attributes['aria-describedby']
		]);
		expect(ids).toHaveLength(4);
		expect(new Set(ids).size).toBe(4);
	});

	it('puts other attributes on the dialog', () => {
		const { drawer } = renderOnServer({ id: 'filters', 'data-test': 'filters' });

		expect(drawer().attributes).toMatchObject({ id: 'filters', 'data-test': 'filters' });
	});
});

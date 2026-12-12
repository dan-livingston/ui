import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DialogFixture from '../fixtures/DialogFixture.svelte';
import { byId as elementById, has, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof DialogFixture>>;

function renderOnServer(props: FixtureProps = {}) {
	const { body } = render(DialogFixture, { props });
	const elements = serverElements(body);
	const dialogs = () => elements.filter((element) => element.name === 'dialog');
	const byId = (id: string | true | undefined) => elementById(elements, id);
	return { elements, dialogs, dialog: () => one(dialogs(), () => true), byId };
}

describe('Dialog on the server', () => {
	it('renders a closed modal dialog labelled by its heading', () => {
		const { dialog, byId } = renderOnServer();

		expect(dialog().attributes).not.toHaveProperty('open');
		expect(dialog().attributes['aria-modal']).toBe('true');
		const heading = byId(dialog().attributes['aria-labelledby']);
		expect(heading.name).toBe('h2');
		expect(heading.text.trim()).toBe('Delete file');
		expect(dialog().text).toContain('The file is gone for good.');
	});

	// The browser opens a modal only from script, so an open dialog renders closed until it hydrates.
	it('renders an open dialog closed, to open once it hydrates', () => {
		const { dialog } = renderOnServer({ open: true });

		expect(dialog().attributes).not.toHaveProperty('open');
	});

	it('links its description, and renders none without one', () => {
		const described = renderOnServer({ description: 'This cannot be undone.' });
		const description = described.byId(described.dialog().attributes['aria-describedby']);
		expect(description.text).toBe('This cannot be undone.');

		expect(renderOnServer().dialog().attributes).not.toHaveProperty('aria-describedby');
	});

	it('renders a close button only when given its label', () => {
		const withLabel = renderOnServer({ closeLabel: 'Close' });
		const close = one(withLabel.elements, has('aria-label', 'Close'));
		expect(close.name).toBe('button');
		expect(close.attributes.type).toBe('button');

		expect(renderOnServer().elements.some(has('aria-label', 'Close'))).toBe(false);
	});

	it('gives each instance its own heading and description IDs', () => {
		const { dialogs } = renderOnServer({ copies: 2, description: 'This cannot be undone.' });

		const ids = dialogs().flatMap((dialog) => [
			dialog.attributes['aria-labelledby'],
			dialog.attributes['aria-describedby']
		]);
		expect(ids).toHaveLength(4);
		expect(new Set(ids).size).toBe(4);
	});

	it('puts other attributes on the dialog', () => {
		const { dialog } = renderOnServer({ id: 'confirm', 'data-test': 'confirm' });

		expect(dialog().attributes).toMatchObject({ id: 'confirm', 'data-test': 'confirm' });
	});
});

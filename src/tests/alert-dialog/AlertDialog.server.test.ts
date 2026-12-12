import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import AlertDialogFixture from '../fixtures/AlertDialogFixture.svelte';
import { byId as elementById, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof AlertDialogFixture>>;

function renderOnServer(props: FixtureProps = {}) {
	const { body } = render(AlertDialogFixture, { props });
	const elements = serverElements(body);
	const dialogs = () => elements.filter((element) => element.name === 'dialog');
	const byId = (id: string | true | undefined) => elementById(elements, id);
	const buttons = () => elements.filter((element) => element.name === 'button');
	return { elements, dialogs, dialog: () => one(dialogs(), () => true), byId, buttons };
}

describe('AlertDialog on the server', () => {
	it('renders a closed modal alert dialog labelled by its heading and described by its message', () => {
		const { dialog, byId } = renderOnServer();

		expect(dialog().attributes).not.toHaveProperty('open');
		expect(dialog().attributes.role).toBe('alertdialog');
		expect(dialog().attributes['aria-modal']).toBe('true');
		const heading = byId(dialog().attributes['aria-labelledby']);
		expect(heading.name).toBe('h2');
		expect(heading.text.trim()).toBe('Delete file');
		expect(byId(dialog().attributes['aria-describedby']).text).toBe('The file is gone for good.');
	});

	// The browser opens a modal only from script, so an open dialog renders closed until it hydrates.
	it('renders an open dialog closed, to open once it hydrates', () => {
		const { dialog } = renderOnServer({ open: true });

		expect(dialog().attributes).not.toHaveProperty('open');
	});

	it('appends a consumer aria-describedby after its message', () => {
		const { dialog, byId } = renderOnServer({ 'aria-describedby': 'note' });

		const [message, note] = String(dialog().attributes['aria-describedby']).split(' ');
		expect(byId(message).text).toBe('The file is gone for good.');
		expect(note).toBe('note');
	});

	it('renders its cancel button first, before the actions, and only the cancel button without them', () => {
		const withActions = renderOnServer();
		expect(withActions.buttons().map((button) => button.text.trim())).toEqual(['Keep', 'Delete']);
		expect(withActions.buttons()[0].attributes.type).toBe('button');

		const without = renderOnServer({ actionLabels: [] });
		expect(without.buttons().map((button) => button.text.trim())).toEqual(['Keep']);
	});

	it('gives each instance its own heading and description IDs', () => {
		const { dialogs } = renderOnServer({ copies: 2 });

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

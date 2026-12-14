import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PopoverFixture from '../fixtures/PopoverFixture.svelte';
import { byId as elementById, has, one, serverElements } from '../fixtures/server-html.js';

type FixtureProps = Partial<ComponentProps<typeof PopoverFixture>>;

function renderOnServer(props: FixtureProps = {}) {
	const { body } = render(PopoverFixture, { props });
	const elements = serverElements(body);
	const dialogs = () => elements.filter(has('role', 'dialog'));
	const buttons = () => elements.filter(has('aria-haspopup', 'dialog'));
	const byId = (id: string | true | undefined) => elementById(elements, id);
	return {
		elements,
		dialogs,
		buttons,
		dialog: () => one(dialogs(), () => true),
		button: () => one(buttons(), () => true),
		byId
	};
}

describe('Popover on the server', () => {
	it('renders a collapsed button controlling a closed popover, named after the button', () => {
		const { button, dialog, byId } = renderOnServer();

		expect(button().name).toBe('button');
		expect(button().attributes).toMatchObject({ type: 'button', 'aria-expanded': 'false' });
		expect(button().text.trim()).toBe('Share');
		expect(byId(button().attributes['aria-controls'])).toBe(dialog());
		expect(dialog().attributes.popover).toBe('manual');
		expect(dialog().attributes).not.toHaveProperty('aria-modal');
		expect(byId(dialog().attributes['aria-labelledby'])).toBe(button());
		expect(dialog().text).toContain('Anyone with the link can view.');
	});

	// The browser shows a popover only from script, so an open one renders closed until it hydrates.
	it('renders an open popover as expanded, to show once it hydrates', () => {
		const { button, dialog } = renderOnServer({ open: true });

		expect(button().attributes['aria-expanded']).toBe('true');
		expect(dialog().attributes.popover).toBe('manual');
	});

	it('names the popover after its heading', () => {
		const { dialog, byId } = renderOnServer({ withHeading: true });

		const heading = byId(dialog().attributes['aria-labelledby']);
		expect(heading.name).toBe('h2');
		expect(heading.text.trim()).toBe('Share file');
	});

	it('renders a close button only when given its label', () => {
		const withLabel = renderOnServer({ closeLabel: 'Close' });
		const close = one(withLabel.elements, has('aria-label', 'Close'));
		expect(close.name).toBe('button');
		expect(close.attributes.type).toBe('button');

		expect(renderOnServer().elements.some(has('aria-label', 'Close'))).toBe(false);
	});

	it('renders a disabled button while disabled', () => {
		expect(renderOnServer({ disabled: true }).button().attributes).toHaveProperty('disabled');
	});

	it('gives each instance its own IDs', () => {
		const { buttons, dialogs } = renderOnServer({ copies: 2, withHeading: true });

		const ids = [
			...buttons().flatMap((button) => [button.attributes.id, button.attributes['aria-controls']]),
			...dialogs().map((dialog) => dialog.attributes['aria-labelledby'])
		];
		expect(ids).toHaveLength(6);
		expect(new Set(ids).size).toBe(6);
	});

	it('names the popover through a consumer aria-labelledby on the button', () => {
		const { button, dialog } = renderOnServer({ 'aria-labelledby': 'share-label' });

		expect(button().attributes['aria-labelledby']).toBe('share-label');
		expect(dialog().attributes['aria-labelledby']).toBe('share-label');
	});

	it('puts other attributes on the button, naming the popover through a consumer id', () => {
		const { button, dialog } = renderOnServer({ id: 'share', 'data-test': 'share' });

		expect(button().attributes).toMatchObject({ id: 'share', 'data-test': 'share' });
		expect(dialog().attributes['aria-labelledby']).toBe('share');
	});
});

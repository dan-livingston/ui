import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MenuButtonFixture from '../fixtures/MenuButtonFixture.svelte';
import {
	ariaLabels,
	elementIds,
	has,
	hasClass,
	isTag,
	one,
	serverElements,
	texts
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof MenuButtonFixture>> = {}) {
	const { body } = render(MenuButtonFixture, { props });
	const elements = serverElements(body);
	const byRole = (role: string) => elements.filter(has('role', role));
	// The items that open submenus have a popup too, but a role of their own.
	const button = () =>
		one(elements, (element) => has('aria-haspopup', 'menu')(element) && !element.attributes.role);

	return {
		elements,
		byRole,
		button,
		root: () => one(elements, hasClass('menu-button')),
		item: (name: string) =>
			one(
				elements,
				(element) => element.attributes.role === 'menuitem' && element.text.trim() === name
			),
		menu: () => one(elements, has('aria-labelledby', String(button().attributes.id)))
	};
}

describe('MenuButton on the server', () => {
	it('renders a button that does not submit, controlling its closed menu', () => {
		const { button, menu } = renderOnServer();

		expect(isTag('button')(button())).toBe(true);
		expect(button().text).toContain('Actions');
		expect(button().attributes).toMatchObject({
			type: 'button',
			'aria-expanded': 'false',
			'aria-controls': menu().attributes.id
		});
		expect(menu().attributes).toMatchObject({ role: 'menu', popover: 'manual' });
	});

	it('renders the submenus closed, each named by and controlled from its item', () => {
		const { byRole, item, elements } = renderOnServer();

		expect(byRole('menu')).toHaveLength(3);
		const opener = item('Open with');
		const submenu = one(elements, has('aria-labelledby', String(opener.attributes.id)));
		expect(opener.attributes).toMatchObject({
			'aria-haspopup': 'menu',
			'aria-expanded': 'false',
			'aria-controls': submenu.attributes.id
		});
		expect(submenu.attributes.popover).toBe('manual');
	});

	it('renders each kind of entry with its role', () => {
		const { byRole } = renderOnServer();

		expect(texts(byRole('menuitemcheckbox'))).toEqual(['Pinned']);
		expect(texts(byRole('menuitemradio'))).toEqual(['Red', 'Blue', 'Green']);
		expect(ariaLabels(byRole('group'))).toEqual(['Color']);
		expect(byRole('separator')).toHaveLength(2);
	});

	it('checks the items checked names', () => {
		const { byRole } = renderOnServer({ checked: ['pinned', 'blue'] });

		const checkedLabels = texts(
			[...byRole('menuitemcheckbox'), ...byRole('menuitemradio')].filter(
				has('aria-checked', 'true')
			)
		);
		expect(checkedLabels).toEqual(['Pinned', 'Blue']);
	});

	it('marks disabled items without disabling the buttons, which stay focusable', () => {
		const { elements } = renderOnServer();

		const disabled = elements.filter(has('aria-disabled', 'true'));
		expect(texts(disabled)).toEqual(['Green', 'Share', 'Delete']);
		expect(disabled.filter((element) => 'disabled' in element.attributes)).toEqual([]);
	});

	it('disables the button with disabled', () => {
		const { button } = renderOnServer({ disabled: true });

		expect(button().attributes).toHaveProperty('disabled');
	});

	it('renders items through the item snippet', () => {
		const { elements } = renderOnServer({ boldItems: true });

		expect(texts(elements.filter(isTag('strong')))).toEqual([
			'Open',
			'Open with',
			'Text editor',
			'Image viewer',
			'Rename',
			'Pinned',
			'Red',
			'Blue',
			'Green',
			'Share',
			'Email',
			'Delete'
		]);
	});

	it('names an icon-only button, and its menu through it, with aria-label', () => {
		const { button, menu } = renderOnServer({ iconOnly: true, 'aria-label': 'More actions' });

		expect(button().attributes['aria-label']).toBe('More actions');
		expect(button().text.trim()).toBe('');
		expect(menu().attributes['aria-labelledby']).toBe(button().attributes.id);
	});

	it('gives each instance its own IDs', () => {
		const { elements, byRole } = renderOnServer({ copies: 2 });

		expect(byRole('menu')).toHaveLength(6);
		const ids = elementIds(elements);
		expect(ids).toHaveLength(2 * (1 + 12 + 3));
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('uses a consumer id on the button, naming the menu through it', () => {
		const { button, menu } = renderOnServer({ id: 'actions' });

		expect(button().attributes.id).toBe('actions');
		expect(menu().attributes['aria-labelledby']).toBe('actions');
	});

	it('puts other attributes on the button, and class and style on the root', () => {
		const { button, root } = renderOnServer({
			title: 'File actions',
			class: 'wide',
			style: 'inline-size: 20rem'
		});

		expect(button().attributes.title).toBe('File actions');
		expect(String(root().attributes.class)).toContain('wide');
		expect(String(root().attributes.style)).toContain('inline-size: 20rem');
	});
});

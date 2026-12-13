import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MenuFixture from '../fixtures/MenuFixture.svelte';
import {
	ariaLabels,
	elementIds,
	has,
	isTag,
	one,
	serverElements,
	texts
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof MenuFixture>> = {}) {
	const { body } = render(MenuFixture, { props });
	const elements = serverElements(body);
	const byRole = (role: string) => elements.filter(has('role', role));

	return {
		elements,
		byRole,
		menu: () => one(elements, has('aria-label', 'File actions')),
		item: (name: string) =>
			one(
				elements,
				(element) => element.attributes.role === 'menuitem' && element.text.trim() === name
			)
	};
}

describe('Menu on the server', () => {
	it('renders the menu and its submenus closed, each submenu named by its item', () => {
		const { byRole, item, menu, elements } = renderOnServer();

		expect(byRole('menu')).toHaveLength(3);
		expect(menu().attributes.popover).toBe('manual');
		const opener = item('Open with');
		const submenu = one(elements, has('aria-labelledby', String(opener.attributes.id)));
		expect(opener.attributes).toMatchObject({
			'aria-haspopup': 'menu',
			'aria-expanded': 'false',
			'aria-controls': submenu.attributes.id
		});
		expect(submenu.attributes.popover).toBe('manual');
	});

	it('renders each kind of entry with its role, as buttons that do not submit', () => {
		const { byRole, elements } = renderOnServer();

		expect(texts(byRole('menuitemcheckbox'))).toEqual(['Pinned']);
		expect(texts(byRole('menuitemradio'))).toEqual(['Red', 'Blue', 'Green']);
		expect(ariaLabels(byRole('group'))).toEqual(['Color']);
		expect(byRole('separator')).toHaveLength(2);
		const items = elements.filter((element) =>
			String(element.attributes.role).startsWith('menuitem')
		);
		expect(items).toHaveLength(12);
		expect(
			items.every((element) => isTag('button')(element) && has('type', 'button')(element))
		).toBe(true);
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

	it('marks disabled items without disabling the buttons', () => {
		const { elements } = renderOnServer();

		const disabled = elements.filter(has('aria-disabled', 'true'));
		expect(texts(disabled)).toEqual(['Green', 'Share', 'Delete']);
		expect(disabled.filter((element) => 'disabled' in element.attributes)).toEqual([]);
	});

	it('renders items through the item snippet', () => {
		const { elements } = renderOnServer({ boldItems: true });

		expect(texts(elements.filter(isTag('strong')))).toHaveLength(12);
	});

	it('takes every ID from ids, so instances given their own get distinct ones', () => {
		const files = elementIds(renderOnServer({ id: 'files' }).elements);
		const photos = elementIds(renderOnServer({ id: 'photos' }).elements);

		expect(files).toHaveLength(12 + 3);
		expect(files.every((id) => String(id).startsWith('files-'))).toBe(true);
		expect(photos.every((id) => String(id).startsWith('photos-'))).toBe(true);
	});
});

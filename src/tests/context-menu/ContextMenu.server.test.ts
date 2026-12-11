import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ContextMenuFixture from '../fixtures/ContextMenuFixture.svelte';
import {
	ariaLabels,
	elementIds,
	has,
	hasClass,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof ContextMenuFixture>> = {}) {
	const { body } = render(ContextMenuFixture, { props: { label: 'File actions', ...props } });
	const elements = serverElements(body);
	const byRole = (role: string) => elements.filter(has('role', role));

	return {
		elements,
		byRole,
		area: () => one(elements, hasClass('context-menu')),
		item: (name: string) =>
			one(elements, (element) => element.attributes.role === 'menuitem' && label(element) === name),
		menu: (name: string) => one(elements, has('aria-label', name))
	};
}

const label = (element: ServerElement) => element.text.trim();
const labels = (elements: ServerElement[]) => elements.map(label);

describe('ContextMenu on the server', () => {
	it('renders the area in the tab order around its content', () => {
		const { area } = renderOnServer();

		expect(area().attributes.tabindex).toBe('0');
		expect(area().text).toContain('photo.jpg');
	});

	it('renders the area out of the tab order with tabindex', () => {
		const { area } = renderOnServer({ tabindex: -1 });

		expect(area().attributes.tabindex).toBe('-1');
	});

	it('renders the menu and its submenus closed, the menu named by label', () => {
		const { byRole, item, menu, elements } = renderOnServer();

		expect(byRole('menu')).toHaveLength(3);
		expect(menu('File actions').attributes.popover).toBe('manual');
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

		expect(labels(byRole('menuitemcheckbox'))).toEqual(['Pinned']);
		expect(labels(byRole('menuitemradio'))).toEqual(['Red', 'Blue', 'Green']);
		expect(ariaLabels(byRole('group'))).toEqual(['Color']);
		expect(byRole('separator')).toHaveLength(2);
	});

	it('checks the items checked names', () => {
		const { byRole } = renderOnServer({ checked: ['pinned', 'blue'] });

		const checkedLabels = [...byRole('menuitemcheckbox'), ...byRole('menuitemradio')]
			.filter(has('aria-checked', 'true'))
			.map(label);
		expect(checkedLabels).toEqual(['Pinned', 'Blue']);
	});

	it('marks disabled items without disabling the buttons, which stay focusable', () => {
		const { elements } = renderOnServer();

		const disabled = elements.filter(has('aria-disabled', 'true'));
		expect(labels(disabled)).toEqual(['Green', 'Share', 'Delete']);
		expect(disabled.filter((element) => 'disabled' in element.attributes)).toEqual([]);
	});

	it('renders items as buttons that do not submit', () => {
		const { elements } = renderOnServer();

		const items = elements.filter((element) =>
			String(element.attributes.role).startsWith('menuitem')
		);
		expect(items).toHaveLength(12);
		expect(
			items.every((element) => isTag('button')(element) && has('type', 'button')(element))
		).toBe(true);
	});

	it('renders items through the item snippet', () => {
		const { elements } = renderOnServer({ boldItems: true });

		expect(labels(elements.filter(isTag('strong')))).toEqual([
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

	it('gives each instance its own IDs', () => {
		const { elements, byRole } = renderOnServer({ copies: 2 });

		expect(byRole('menu')).toHaveLength(6);
		const ids = elementIds(elements);
		expect(ids).toHaveLength(2 * (12 + 3));
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the area', () => {
		const { area } = renderOnServer({ id: 'photo', role: 'region', 'aria-label': 'Photo' });

		expect(area().attributes).toMatchObject({ id: 'photo', role: 'region', 'aria-label': 'Photo' });
	});
});

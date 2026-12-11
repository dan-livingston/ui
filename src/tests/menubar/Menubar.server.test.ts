import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import MenubarFixture from '../fixtures/MenubarFixture.svelte';
import {
	elementIds,
	has,
	isTag,
	one,
	serverElements,
	type ServerElement
} from '../fixtures/server-html.js';

function renderOnServer(props: Partial<ComponentProps<typeof MenubarFixture>> = {}) {
	const { body } = render(MenubarFixture, { props: { label: 'Editor', ...props } });
	const elements = serverElements(body);
	const byRole = (role: string) => elements.filter(has('role', role));

	return {
		elements,
		byRole,
		menubar: () => one(elements, has('role', 'menubar')),
		item: (name: string) =>
			one(elements, (element) => element.attributes.role === 'menuitem' && label(element) === name),
		menu: (labelledBy: string) => one(elements, has('aria-labelledby', labelledBy))
	};
}

const label = (element: ServerElement) => element.text.trim();
const labels = (elements: ServerElement[]) => elements.map(label);

describe('Menubar on the server', () => {
	it('renders a named menubar of items, the first in the tab order', () => {
		const { elements, menubar } = renderOnServer();

		expect(menubar().attributes['aria-label']).toBe('Editor');
		const tabbable = elements.filter(has('tabindex', '0'));
		expect(labels(tabbable)).toEqual(['File']);
	});

	it('renders every menu closed, labelled by its item', () => {
		const { byRole, item, menu } = renderOnServer();

		const menus = byRole('menu');
		expect(menus).toHaveLength(5);
		for (const name of ['File', 'Edit', 'View', 'Window', 'Open recent']) {
			const opener = item(name);
			expect(opener.attributes).toMatchObject({
				'aria-haspopup': 'menu',
				'aria-expanded': 'false',
				'aria-controls': menu(String(opener.attributes.id)).attributes.id
			});
			expect(menu(String(opener.attributes.id)).attributes.popover).toBe('manual');
		}
		expect(item('Help').attributes).not.toHaveProperty('aria-haspopup');
	});

	it('renders each kind of entry with its role', () => {
		const { byRole } = renderOnServer();

		expect(labels(byRole('menuitemcheckbox'))).toEqual(['Word wrap', 'Ruler']);
		expect(labels(byRole('menuitemradio'))).toEqual(['Small', 'Medium', 'Large']);
		expect(byRole('group').map((group) => group.attributes['aria-label'])).toEqual(['Zoom']);
		expect(byRole('separator')).toHaveLength(2);
	});

	it('checks the items checked names', () => {
		const { byRole } = renderOnServer({ checked: ['ruler', 'large'] });

		const checkedLabels = [...byRole('menuitemcheckbox'), ...byRole('menuitemradio')]
			.filter(has('aria-checked', 'true'))
			.map(label);
		expect(checkedLabels).toEqual(['Ruler', 'Large']);
	});

	it('marks disabled items without disabling the buttons, which stay focusable', () => {
		const { elements } = renderOnServer();

		const disabled = elements.filter(has('aria-disabled', 'true'));
		expect(labels(disabled)).toEqual(['Print', 'Large', 'Window']);
		expect(disabled.filter((element) => 'disabled' in element.attributes)).toEqual([]);
	});

	it('renders items as buttons that do not submit', () => {
		const { elements } = renderOnServer();

		const items = elements.filter((element) =>
			String(element.attributes.role).startsWith('menuitem')
		);
		expect(items).toHaveLength(20);
		expect(
			items.every((element) => isTag('button')(element) && has('type', 'button')(element))
		).toBe(true);
	});

	it('names the menubar by a visible label through aria-labelledby', () => {
		const { menubar } = renderOnServer({ label: undefined, 'aria-labelledby': 'editor-heading' });

		expect(menubar().attributes['aria-labelledby']).toBe('editor-heading');
		expect(menubar().attributes).not.toHaveProperty('aria-label');
	});

	it('renders items through the item snippet', () => {
		const { elements } = renderOnServer({ boldItems: true });

		expect(labels(elements.filter(isTag('strong')))).toEqual([
			'File',
			'New',
			'Open',
			'Open recent',
			'Notes.txt',
			'Todo.txt',
			'Print',
			'Quit',
			'Edit',
			'Undo',
			'Redo',
			'View',
			'Word wrap',
			'Ruler',
			'Small',
			'Medium',
			'Large',
			'Window',
			'Minimize',
			'Help'
		]);
	});

	it('gives each instance its own IDs', () => {
		const { elements, byRole } = renderOnServer({ copies: 2 });

		expect(byRole('menubar')).toHaveLength(2);
		const ids = elementIds(elements);
		expect(ids).toHaveLength(2 * (20 + 5));
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('puts other attributes on the menubar', () => {
		const { menubar } = renderOnServer({ id: 'editor-menubar', 'data-test': 'editor' });

		expect(menubar().attributes).toMatchObject({ id: 'editor-menubar', 'data-test': 'editor' });
	});
});

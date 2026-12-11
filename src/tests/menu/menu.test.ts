import { describe, expect, it } from 'vitest';
import type { MenubarMenuEntry, MenubarRadioGroup } from '#lib';
import {
	checkedAfter,
	childKey,
	hasSubmenu,
	heldForBrowser,
	labelsOf,
	menuEntries,
	menuSections,
	openPathTo,
	opens,
	parentKey,
	roles
} from '#lib/menu/menu.js';
import { press } from '../fixtures/key-press.js';
const zoom: MenubarRadioGroup = {
	type: 'radio-group',
	label: 'Zoom',
	items: [
		{ value: 'small', label: 'Small' },
		{ value: 'large', label: 'Large' }
	]
};

const entries: MenubarMenuEntry[] = [
	{ value: 'new', label: 'New' },
	{ type: 'separator' },
	{ type: 'checkbox', value: 'wrap', label: 'Word wrap' },
	zoom,
	{ value: 'recent', label: 'Recent', items: [] }
];

describe('childKey', () => {
	it('keys a menubar item by its index, and a menu entry by its index after its parent’s key', () => {
		expect(childKey(undefined, 3)).toBe('3');
		expect(childKey('3', 0)).toBe('3-0');
		expect(childKey('3-0', 2)).toBe('3-0-2');
	});

	it('keys the entries of a menu opened from no item by their index alone', () => {
		expect(childKey('', 2)).toBe('2');
	});
});

describe('menuEntries', () => {
	it('lists the focusable items in order, keyed by their place, skipping separators', () => {
		expect(menuEntries(entries, '1')).toEqual([
			{ kind: 'item', key: '1-0', item: entries[0] },
			{ kind: 'checkbox', key: '1-2', item: entries[2] },
			{ kind: 'radio', key: '1-3-0', item: zoom.items[0], group: zoom },
			{ kind: 'radio', key: '1-3-1', item: zoom.items[1], group: zoom },
			{ kind: 'item', key: '1-4', item: entries[4] }
		]);
	});

	it('lists nothing for an empty menu', () => {
		expect(menuEntries([], '0')).toEqual([]);
	});
});

describe('menuSections', () => {
	it('lists the parts of a menu in order, its radio items grouped under their label', () => {
		const [item, checkbox, radio, other, recent] = menuEntries(entries, '1');
		expect(menuSections(entries, '1')).toEqual([
			{ type: 'entry', entry: item },
			{ type: 'separator' },
			{ type: 'entry', entry: checkbox },
			{ type: 'group', label: 'Zoom', entries: [radio, other] },
			{ type: 'entry', entry: recent }
		]);
	});
});

describe('hasSubmenu', () => {
	it('tells an item that opens a submenu, even an empty one, from one that runs a command', () => {
		expect(hasSubmenu({ value: 'recent', label: 'Recent', items: [] })).toBe(true);
		expect(hasSubmenu({ value: 'new', label: 'New' })).toBe(false);
	});
});

describe('opens', () => {
	it('opens an enabled item’s submenu, but neither a disabled one’s nor an item without one', () => {
		expect(opens({ value: 'recent', label: 'Recent', items: [] })).toBe(true);
		expect(opens({ value: 'recent', label: 'Recent', items: [], disabled: true })).toBe(false);
		expect(opens({ value: 'new', label: 'New' })).toBe(false);
	});
});

describe('labelsOf', () => {
	it('keeps each item’s label and drops disabled, so the keys reach every item', () => {
		const items = [
			{ value: 'new', label: 'New' },
			{ value: 'print', label: 'Print', disabled: true }
		];
		expect(labelsOf(items)).toEqual([{ label: 'New' }, { label: 'Print' }]);
	});
});

describe('roles', () => {
	it('gives each kind of entry its menu item role', () => {
		expect(roles).toEqual({
			item: 'menuitem',
			checkbox: 'menuitemcheckbox',
			radio: 'menuitemradio'
		});
	});
});

describe('checkedAfter', () => {
	const [, wrap, small, large] = menuEntries(entries, '0');
	if (wrap.kind === 'item' || small.kind === 'item' || large.kind === 'item') throw new Error();

	it('turns a checkbox item’s value on and off', () => {
		expect(checkedAfter(['small'], wrap)).toEqual(['small', 'wrap']);
		expect(checkedAfter(['wrap', 'small'], wrap)).toEqual(['small']);
	});

	it('turns a radio item’s value on in place of the rest of its group’s', () => {
		expect(checkedAfter(['wrap', 'small'], large)).toEqual(['wrap', 'large']);
		expect(checkedAfter([], small)).toEqual(['small']);
	});

	it('changes nothing for a radio item already checked', () => {
		expect(checkedAfter(['small', 'wrap'], small)).toBeUndefined();
	});
});

describe('openPathTo', () => {
	it('lists the keys from the menubar item down to the given one', () => {
		expect(openPathTo('2')).toEqual(['2']);
		expect(openPathTo('2-0-3')).toEqual(['2', '2-0', '2-0-3']);
	});

	it('lists no submenus for a menu opened from no item', () => {
		expect(openPathTo('')).toEqual([]);
	});
});

describe('parentKey', () => {
	it('gives the key of the item whose submenu holds an entry, past a radio item’s group', () => {
		const [item, checkbox, radio] = menuEntries(entries, '2-1');
		expect(parentKey(item)).toBe('2-1');
		expect(parentKey(checkbox)).toBe('2-1');
		expect(parentKey(radio)).toBe('2-1');
	});

	it('gives the key of a menu opened from no item to the entries in it', () => {
		const [item, , radio] = menuEntries(entries, '');
		expect(item.key).toBe('0');
		expect(parentKey(item)).toBe('');
		expect(parentKey(radio)).toBe('');
	});
});

describe('heldForBrowser', () => {
	it('leaves keys held with Alt, Control or Meta to the browser', () => {
		expect(heldForBrowser(press('ArrowLeft', { altKey: true }))).toBe(true);
		expect(heldForBrowser(press('ArrowDown', { ctrlKey: true }))).toBe(true);
		expect(heldForBrowser(press('Enter', { metaKey: true }))).toBe(true);
	});

	it('keeps keys pressed alone', () => {
		expect(heldForBrowser(press('ArrowLeft', {}))).toBe(false);
	});

	it('keeps Escape and Tab with modifiers, so they still close the menus', () => {
		expect(heldForBrowser(press('Escape', { altKey: true }))).toBe(false);
		expect(heldForBrowser(press('Tab', { ctrlKey: true }))).toBe(false);
	});
});

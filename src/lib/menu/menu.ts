import type { Snippet } from 'svelte';
import type { LabelledItem } from '../list-navigation/list-navigation.js';
import type { PopupPlacement } from '../popup/popup.js';
import type { MenuTree } from './menu-tree.svelte.js';

/*
	The menus Menubar, ContextMenu and MenuButton open, apart from the DOM. Each component declares
	its own public entry types, shaped like these, so its API reference names only its own.
*/

/** An item that runs a command or, with `items`, opens a submenu of them. */
export interface MenuCommand extends LabelledItem {
	type?: 'item';
	items?: MenuContent[];
}

/** An item that turns its value on or off. */
export interface MenuCheckboxItem extends LabelledItem {
	type: 'checkbox';
}

/** A set of radio items, of which one at a time is checked. */
export interface MenuRadioGroup {
	type: 'radio-group';
	label?: string;
	items: LabelledItem[];
}

/** Anything a menu holds. */
export type MenuContent = MenuCommand | MenuCheckboxItem | MenuRadioGroup | { type: 'separator' };

/**
 * A focusable item of a menu, in the order the menu shows it, with the key that identifies it
 * within the component: its index path, such as `1-0-2`.
 */
export type MenuEntry =
	| { kind: 'item'; key: string; item: MenuCommand }
	| { kind: 'checkbox'; key: string; item: MenuCheckboxItem }
	| { kind: 'radio'; key: string; item: LabelledItem; group: MenuRadioGroup };

/** An item a user can focus and pick, as an `item` snippet receives it. */
export type MenuLabelledItem = MenuEntry['item'];

/** The element IDs of a component's items and menus, each keyed as `MenuEntry` keys them. */
export const menuIds = (id: string) => ({
	itemId: (key: string) => `${id}-item-${key}`,
	menuId: (key: string) => `${id}-menu-${key}`
});

/**
 * The key of the entry at `index` among the entries of the item keyed `parent`. A menu opened from
 * no item, as a context menu is, has the key `''`, and its entries are keyed by index alone.
 */
export const childKey = (parent: string | undefined, index: number) =>
	parent ? `${parent}-${index}` : String(index);

/** A part of a menu as it renders: a line, a group of radio items, or one item. */
export type MenuSection =
	| { type: 'separator' }
	| { type: 'group'; label?: string; entries: MenuEntry[] }
	| { type: 'entry'; entry: MenuEntry };

/** The parts of a menu holding `entries`, opened from the item keyed `parent`, in order. */
export function menuSections(entries: readonly MenuContent[], parent: string): MenuSection[] {
	return entries.map((entry, index): MenuSection => {
		const key = childKey(parent, index);
		switch (entry.type) {
			case 'separator':
				return { type: 'separator' };
			case 'checkbox':
				return { type: 'entry', entry: { kind: 'checkbox', key, item: entry } };
			case 'radio-group':
				return {
					type: 'group',
					label: entry.label,
					entries: entry.items.map((item, choice) => ({
						kind: 'radio',
						key: childKey(key, choice),
						item,
						group: entry
					}))
				};
			default:
				return { type: 'entry', entry: { kind: 'item', key, item: entry } };
		}
	});
}

/** The focusable items of a menu holding `entries`, in the order its sections render them. */
export function menuEntries(entries: readonly MenuContent[], parent: string): MenuEntry[] {
	return menuSections(entries, parent).flatMap((section) => {
		if (section.type === 'group') return section.entries;
		return section.type === 'entry' ? [section.entry] : [];
	});
}

/** The key of the item whose submenu holds `entry`; a radio item's group sits between them. */
export function parentKey(entry: MenuEntry): string {
	return entry.key
		.split('-')
		.slice(0, entry.kind === 'radio' ? -2 : -1)
		.join('-');
}

/** Whether `item` opens a submenu. */
export const hasSubmenu = <T extends MenuCommand>(item: T): item is T & { items: MenuContent[] } =>
	item.items !== undefined;

/** Whether `item` opens its submenu when picked. */
export const opens = (item: MenuCommand) => hasSubmenu(item) && !item.disabled;

/**
 * The items as the arrow keys and typeahead see them: each by its label, none disabled, so a
 * keyboard user can find disabled ones too.
 */
export const labelsOf = (list: readonly { label: string }[]) =>
	list.map(({ label }) => ({ label }));

/** The ARIA role of each kind of entry. */
export const roles = {
	item: 'menuitem',
	checkbox: 'menuitemcheckbox',
	radio: 'menuitemradio'
} as const satisfies Record<MenuEntry['kind'], string>;

/**
 * The `checked` values after picking `entry`: a checkbox turns its value on or off, and a radio item
 * turns its value on and the rest of its group's off. Undefined when picking it changes nothing,
 * as for a radio item already checked.
 */
export function checkedAfter(
	checked: readonly string[],
	entry: Exclude<MenuEntry, { kind: 'item' }>
): string[] | undefined {
	const { value } = entry.item;
	if (entry.kind === 'checkbox') {
		return checked.includes(value)
			? checked.filter((other) => other !== value)
			: [...checked, value];
	}
	if (checked.includes(value)) return undefined;
	const group = new Set(entry.group.items.map((item) => item.value));
	return [...checked.filter((other) => !group.has(other)), value];
}

/**
 * The keys of the items whose submenus stay open when the submenu of the item keyed `key` opens:
 * its ancestors and itself. None for `''`, a menu opened from no item.
 */
export function openPathTo(key: string): string[] {
	if (key === '') return [];
	const indexes = key.split('-');
	return indexes.map((_, depth) => indexes.slice(0, depth + 1).join('-'));
}

/**
 * Whether a menu leaves `event` to the browser: a key held with Alt, Control or Meta belongs to the
 * browser and assistive technology, such as Alt+Left for back. Escape and Tab still close the menus.
 */
export function heldForBrowser(
	event: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'>
): boolean {
	const modified = event.altKey || event.ctrlKey || event.metaKey;
	return modified && event.key !== 'Escape' && event.key !== 'Tab';
}

/** A menu and the submenus inside it, as a component that opens menus renders them. */
export interface MenuProps {
	tree: MenuTree;
	ids: ReturnType<typeof menuIds>;
	/** The key of the item that opens the menu, or `''` for a menu opened from no item. */
	key: string;
	entries: readonly MenuContent[];
	checked: readonly string[];
	open: boolean;
	/** Where the menu opens beside its anchor; submenus open beside their items. */
	placement: PopupPlacement;
	item?: Snippet<[MenuLabelledItem]>;
	'aria-label'?: string;
	'aria-labelledby'?: string;
	ref?: HTMLDivElement;
}

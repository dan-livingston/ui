import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { LabelledItem } from '../list-navigation/list-navigation.js';

/**
 * An item that runs a command, reported through `onselect`, or, with `items`, opens a submenu of
 * them instead.
 */
export interface MenubarItem extends LabelledItem {
	type?: 'item';
	items?: MenubarMenuEntry[];
}

/** An item that turns its value on or off in `checked`. */
export interface MenubarCheckbox extends LabelledItem {
	type: 'checkbox';
}

/** One choice of a radio group: picking it puts its value in `checked` in place of the others'. */
export interface MenubarRadio extends LabelledItem {}

/** A set of radio items, of which one at a time is checked. */
export interface MenubarRadioGroup {
	type: 'radio-group';
	/** Names the group for assistive technology. */
	label?: string;
	items: MenubarRadio[];
}

/** A line between groups of items. */
export interface MenubarSeparator {
	type: 'separator';
}

/** Anything a menu holds. */
export type MenubarMenuEntry = MenubarItem | MenubarCheckbox | MenubarRadioGroup | MenubarSeparator;

/** An item a user can focus and pick, as the `item` snippet receives it. */
export type MenubarLabelledItem = MenubarItem | MenubarCheckbox | MenubarRadio;

/**
 * A focusable item of a menu, in the order the menu shows it, with the key that identifies it
 * within the menubar: its index path from the menubar, such as `1-0-2`.
 */
export type MenuEntry =
	| { kind: 'item'; key: string; item: MenubarItem }
	| { kind: 'checkbox'; key: string; item: MenubarCheckbox }
	| { kind: 'radio'; key: string; item: MenubarRadio; group: MenubarRadioGroup };

/** The key of the entry at `index` among the entries of the item keyed `parent`, if any. */
export const childKey = (parent: string | undefined, index: number) =>
	parent === undefined ? String(index) : `${parent}-${index}`;

/** A part of a menu as it renders: a line, a group of radio items, or one item. */
export type MenuSection =
	| { type: 'separator' }
	| { type: 'group'; label?: string; entries: MenuEntry[] }
	| { type: 'entry'; entry: MenuEntry };

/** The parts of a menu holding `entries`, opened from the item keyed `parent`, in order. */
export function menuSections(entries: readonly MenubarMenuEntry[], parent: string): MenuSection[] {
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
export function menuEntries(entries: readonly MenubarMenuEntry[], parent: string): MenuEntry[] {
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

/** Whether `key` is a menubar item's, rather than an item's inside a menu. */
export const onMenubar = (key: string) => !key.includes('-');

/** The index of the menubar item that the item keyed `key` is, or sits under. */
export const menubarIndex = (key: string) => Number(key.split('-')[0]);

/** Whether `item` opens a submenu. */
export const hasSubmenu = (
	item: MenubarItem
): item is MenubarItem & { items: MenubarMenuEntry[] } => item.items !== undefined;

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
 * its ancestors and itself.
 */
export function openPathTo(key: string): string[] {
	const indexes = key.split('-');
	return indexes.map((_, depth) => indexes.slice(0, depth + 1).join('-'));
}

/** Attributes Menubar sets on its menubar itself; consumers can't override them. */
type OwnedMenubarAttribute = 'role' | 'aria-label' | 'children' | `bind:${string}`;

interface MenubarOwnProps {
	/**
	 * The menubar's accessible name. Leave it out when the menubar has a visible label, and pass
	 * that label's ID as `aria-labelledby` instead.
	 */
	label?: string;
	/**
	 * The menubar's items, each usually opening a menu. Values must be unique across the whole
	 * menubar.
	 */
	items: MenubarItem[];
	/** The values of the checked checkbox and radio items. */
	checked?: string[];
	/** Renders an item's content in place of its label. */
	item?: Snippet<[MenubarLabelledItem]>;
	/** Called with an item's value when the user picks an item with no submenu. */
	onselect?: (value: string) => void;
	oncheckedchange?: (checked: string[]) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the menubar. */
export interface MenubarProps
	extends
		MenubarOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedMenubarAttribute | keyof MenubarOwnProps> {}

/**
 * Whether Menubar leaves `event` to the browser: a key held with Alt, Control or Meta belongs to
 * the browser and assistive technology, such as Alt+Left for back. Escape and Tab still close the
 * menus.
 */
export function heldForBrowser(
	event: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'>
): boolean {
	const modified = event.altKey || event.ctrlKey || event.metaKey;
	return modified && event.key !== 'Escape' && event.key !== 'Tab';
}

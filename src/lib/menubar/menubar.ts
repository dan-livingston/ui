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

/** Whether `key` is a menubar item's, rather than an item's inside a menu. */
export const onMenubar = (key: string) => !key.includes('-');

/** The index of the menubar item that the item keyed `key` is, or sits under. */
export const menubarIndex = (key: string) => Number(key.split('-')[0]);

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

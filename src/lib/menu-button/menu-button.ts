import type { Snippet } from 'svelte';
import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';
import type { LabelledItem } from '../list-navigation/list-navigation.js';

/**
 * An item that runs a command, reported through `onselect`, or, with `items`, opens a submenu of
 * them instead.
 */
export interface MenuButtonItem extends LabelledItem {
	type?: 'item';
	items?: MenuButtonEntry[];
}

/** An item that turns its value on or off in `checked`. */
export interface MenuButtonCheckbox extends LabelledItem {
	type: 'checkbox';
}

/** One choice of a radio group: picking it puts its value in `checked` in place of the others'. */
export interface MenuButtonRadio extends LabelledItem {}

/** A set of radio items, of which one at a time is checked. */
export interface MenuButtonRadioGroup {
	type: 'radio-group';
	/** Names the group for assistive technology. */
	label?: string;
	items: MenuButtonRadio[];
}

/** A line between groups of items. */
export interface MenuButtonSeparator {
	type: 'separator';
}

/** Anything the menu holds. */
export type MenuButtonEntry =
	MenuButtonItem | MenuButtonCheckbox | MenuButtonRadioGroup | MenuButtonSeparator;

/** An item a user can focus and pick, as the `item` snippet receives it. */
export type MenuButtonLabelledItem = MenuButtonItem | MenuButtonCheckbox | MenuButtonRadio;

/**
 * Attributes MenuButton sets on its button itself; consumers can't override them. `disabled`
 * carries the disabled state, so a consumer `aria-disabled` can't announce one the button doesn't
 * honour.
 */
type OwnedMenuButtonAttribute =
	| 'type'
	| 'aria-haspopup'
	| 'aria-expanded'
	| 'aria-controls'
	| 'aria-pressed'
	| 'aria-disabled'
	| `bind:${string}`;

interface MenuButtonOwnProps {
	/**
	 * The button's content, which also names the button and its menu. For an icon alone, hide the
	 * icon from assistive technology and name the button with `aria-label`.
	 */
	children: Snippet;
	/** The menu's entries. Values must be unique across the whole menu, submenus included. */
	items: MenuButtonEntry[];
	/** The values of the checked checkbox and radio items. */
	checked?: string[];
	/** Renders an item's content in place of its label. */
	item?: Snippet<[MenuButtonLabelledItem]>;
	disabled?: boolean;
	/** Called with an item's value when the user picks an item with no submenu. */
	onselect?: (value: string) => void;
	oncheckedchange?: (checked: string[]) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLButtonElement | null;
}

/** Every other attribute goes to the button. */
export interface MenuButtonProps
	extends
		MenuButtonOwnProps,
		Omit<HTMLButtonAttributes, OwnedMenuButtonAttribute | keyof MenuButtonOwnProps> {}

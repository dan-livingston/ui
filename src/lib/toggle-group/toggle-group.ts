import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import {
	firstSelectedIndex,
	type LabelledItem,
	type Orientation
} from '../list-navigation/list-navigation.js';

export interface ToggleGroupItem extends LabelledItem {}

export type ToggleGroupOrientation = Orientation;

/**
 * The index of the item Tab enters the group on: the one last focused, while it's enabled, so Tab
 * back in returns to it; otherwise the first enabled pressed item, or the first enabled one. -1
 * when every item is disabled.
 */
export function tabStopIndex(
	items: readonly ToggleGroupItem[],
	pressed: readonly string[],
	lastFocused: string | undefined
): number {
	const index = items.findIndex((item) => item.value === lastFocused && !item.disabled);
	return index === -1 ? firstSelectedIndex(items, pressed) : index;
}

/** Attributes ToggleGroup sets on its group itself; consumers can't override them. */
type OwnedGroupAttribute =
	'role' | 'aria-orientation' | 'aria-label' | 'children' | `bind:${string}`;

interface ToggleGroupOwnProps {
	/**
	 * The group's accessible name. Leave it out when the group has a visible label, and pass that
	 * label's ID as `aria-labelledby` instead.
	 */
	label?: string;
	/** Item values must be unique. */
	items: ToggleGroupItem[];
	/** The values of the pressed items. Unless `multiple`, only the first one counts. */
	value?: string[];
	/**
	 * Lets more than one item be pressed at once. Otherwise pressing an item releases the one
	 * pressed before it, and pressing the pressed item releases it.
	 */
	multiple?: boolean;
	/** Lays the buttons out in a row or a column. The arrow keys along it move between them. */
	orientation?: ToggleGroupOrientation;
	disabled?: boolean;
	/**
	 * Renders an item's content, such as an icon, in place of its label. The label stays the
	 * button's accessible name, so keep any text the snippet shows the same as the label.
	 */
	item?: Snippet<[ToggleGroupItem]>;
	onchange?: (value: string[]) => void;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the group. */
export interface ToggleGroupProps
	extends
		ToggleGroupOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedGroupAttribute | keyof ToggleGroupOwnProps> {}

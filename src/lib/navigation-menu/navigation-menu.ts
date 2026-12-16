import { arrowSteps, enabledItems, navigatedIndex } from '../list-navigation/list-navigation.js';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** A link to a page of the site. */
export interface NavigationMenuLink {
	label: string;
	href: string;
}

/** A button that shows and hides a list of links. */
export interface NavigationMenuSection {
	label: string;
	links: NavigationMenuLink[];
}

/** Anything the menu's top level holds. */
export type NavigationMenuItem = NavigationMenuLink | NavigationMenuSection;

export const isSection = (item: NavigationMenuItem): item is NavigationMenuSection =>
	'links' in item;

/**
 * The arrows that move focus, as the APG's example has it: Down Arrow and the arrow pointing toward
 * the end of the line go to the next item, Up Arrow and the other one to the previous, whichever way
 * the items run. `direction`, a computed `direction`, swaps Left and Right in right-to-left text.
 */
export const navigationSteps = (direction: string) => arrowSteps('both', direction);

/**
 * The index `key` moves focus to from `from` among `count` items, along a row of top-level items or
 * down a section's links: the arrows `navigationSteps` names step, stopping at either end rather
 * than wrapping, as the APG's example does, and Home and End go to either end. Undefined for any
 * other key.
 */
export const navigationIndex = (
	count: number,
	from: number,
	key: string,
	direction: string
): number | undefined =>
	navigatedIndex(enabledItems(count), from, key, navigationSteps(direction), { wrap: false });

/**
 * `svelte/elements` has no type of its own for `nav`, which takes the global attributes. The name
 * tells readers, and the docs' API reference, which element the attributes go to.
 */
type HTMLNavAttributes = HTMLAttributes<HTMLElement>;

/**
 * Attributes NavigationMenu sets on its element itself; consumers can't override them. `label` gives
 * the landmark its name, so it owns `aria-label`.
 */
type OwnedNavigationMenuAttribute = 'children' | 'aria-label' | `bind:${string}`;

interface NavigationMenuOwnProps {
	/** The top level of the menu, in order: links, and sections that each show a list of links. */
	items: NavigationMenuItem[];
	/**
	 * Names the navigation landmark, such as `"Main"`, to tell it apart from the page's other
	 * navigation. Not shown.
	 */
	label: string;
	/**
	 * The `href` of the page being shown, matched exactly. The link to it is marked as the current
	 * page. The menu doesn't move the mark when a link is followed, since only the router knows
	 * whether the navigation happened.
	 */
	current?: string;
	/** Renders the content of a link or section button in place of its label. */
	item?: Snippet<[NavigationMenuItem]>;
	class?: ClassValue;
	ref?: HTMLElement | null;
}

/** Every other attribute goes to the `nav` element. */
export interface NavigationMenuProps
	extends
		NavigationMenuOwnProps,
		Omit<HTMLNavAttributes, OwnedNavigationMenuAttribute | keyof NavigationMenuOwnProps> {}

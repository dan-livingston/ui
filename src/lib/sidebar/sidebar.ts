import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** The landmark the sidebar is: `navigation` renders a `<nav>`, `complementary` an `<aside>`. */
export type SidebarLandmark = 'navigation' | 'complementary';

/**
 * The viewport widths at which the sidebar shows in place rather than collapsing into a drawer.
 * The component's stylesheet repeats it, since a media query can't read a custom property.
 */
export const sidebarWideQuery = '(width >= 48rem)';

/**
 * The landmark's attributes, named after its default `<nav>` for the API reference. An `<aside>`
 * takes the same ones.
 */
type HTMLNavAttributes = HTMLAttributes<HTMLElement>;

/**
 * Attributes Sidebar sets on its landmark itself; consumers can't override them. The landmark is a
 * popover, which the toggle opens as the drawer.
 */
type OwnedLandmarkAttribute = 'popover' | 'children' | `bind:${string}`;

interface SidebarOwnProps {
	/**
	 * The toggle button's content, which also gives it its accessible name. The button shows only on
	 * narrow screens, where the sidebar collapses into a drawer.
	 */
	toggle: Snippet;
	/** The landmark's content, shown in place on wide screens and in the drawer on narrow ones. */
	children: Snippet;
	landmark?: SidebarLandmark;
	/**
	 * The accessible name of a close button in the drawer's corner. Without it, there's no such
	 * button.
	 */
	closeLabel?: string;
	/**
	 * Whether the drawer is open. It opens only on narrow screens, and closes when the viewport widens
	 * enough to show the sidebar in place.
	 */
	open?: boolean;
	onopenchange?: (open: boolean) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLElement | null;
}

/** Every other attribute goes to the landmark. */
export interface SidebarProps
	extends
		SidebarOwnProps,
		Omit<HTMLNavAttributes, OwnedLandmarkAttribute | keyof SidebarOwnProps> {}

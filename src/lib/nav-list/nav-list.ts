import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** A link to a page of the app or site. */
export interface NavListLink {
	label: string;
	href: string;
}

/** A list of links, under an optional heading that names it. */
export interface NavListSection<T extends NavListLink = NavListLink> {
	/** Shown above the links, and names their list for assistive technology. */
	heading?: string;
	links: T[];
}

/** Attributes NavList sets on its element itself; consumers can't override them. */
type OwnedNavListAttribute = 'children' | `bind:${string}`;

interface NavListOwnProps<T extends NavListLink> {
	sections: NavListSection<T>[];
	/**
	 * The `href` of the page being shown, matched exactly. The link to it is marked as the current
	 * page. The list doesn't move the mark when a link is followed, since only the router knows
	 * whether the navigation happened.
	 */
	current?: string;
	/**
	 * Renders content at the end of each link, such as a count, from the link's own data. It reads as
	 * part of the link's name.
	 */
	trailing?: Snippet<[T]>;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/**
 * Every other attribute goes to the element around the lists. It isn't a landmark, so put it inside
 * one, such as Sidebar or a `nav`.
 */
export interface NavListProps<T extends NavListLink = NavListLink>
	extends
		NavListOwnProps<T>,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedNavListAttribute | keyof NavListOwnProps<T>> {}

import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

export interface BreadcrumbItem {
	label: string;
	href: string;
}

/**
 * `svelte/elements` has no type of its own for `nav`, which takes the global attributes. The name
 * tells readers, and the docs' API reference, which element the attributes go to.
 */
type HTMLNavAttributes = HTMLAttributes<HTMLElement>;

/**
 * Attributes Breadcrumb sets on its element itself; consumers can't override them. `label` gives
 * the landmark its name, so it owns `aria-label`.
 */
type OwnedBreadcrumbAttribute = 'children' | 'aria-label' | `bind:${string}`;

interface BreadcrumbOwnProps {
	/** The trail from the top of the site down to the current page, which is the last item. */
	items: BreadcrumbItem[];
	/**
	 * Names the navigation landmark, such as `"Breadcrumb"`, to tell it apart from the page's other
	 * navigation. Not shown.
	 */
	label: string;
	/** Renders a link's content in place of its label. */
	item?: Snippet<[BreadcrumbItem]>;
	/** Renders the mark between links in place of a slash. Hidden from assistive technology. */
	separator?: Snippet;
	class?: ClassValue;
	ref?: HTMLElement | null;
}

/** Every other attribute goes to the `nav` element. */
export interface BreadcrumbProps
	extends
		BreadcrumbOwnProps,
		Omit<HTMLNavAttributes, OwnedBreadcrumbAttribute | keyof BreadcrumbOwnProps> {}

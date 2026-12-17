import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/**
 * Attributes ScrollRegion sets on its element itself; consumers can't override them. It gives the
 * role and tab stop only while its content overflows it.
 */
type OwnedScrollRegionAttribute = 'role' | 'tabindex' | `bind:${string}`;

interface ScrollRegionOwnProps {
	/** The content, such as a wide table, code or an image, which scrolls when it doesn't fit. */
	children: Snippet;
	/**
	 * Names the region. Without it or `aria-labelledby`, the scroller takes only a tab stop while
	 * its content overflows, and no region role, which needs a name.
	 */
	'aria-label'?: string | null;
	/** Names the region by the elements with these IDs, over `aria-label`. */
	'aria-labelledby'?: string | null;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the scroller. */
export interface ScrollRegionProps
	extends
		ScrollRegionOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedScrollRegionAttribute | keyof ScrollRegionOwnProps> {}

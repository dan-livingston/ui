import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { Orientation } from '../list-navigation/list-navigation.js';

export type SeparatorOrientation = Orientation;

/**
 * Attributes Separator sets on its element itself; consumers can't override them. It owns
 * `tabindex` so it stays static: a focusable separator is a window splitter, which ARIA requires
 * to carry a value.
 */
type OwnedSeparatorAttribute =
	'children' | 'role' | 'aria-orientation' | 'tabindex' | `bind:${string}`;

interface SeparatorOwnProps {
	/** A vertical separator stretches to the height of the flex or grid row it sits in. */
	orientation?: SeparatorOrientation;
	/**
	 * Hides the separator from assistive technology, for a line that only decorates and divides
	 * nothing a reader needs told apart.
	 */
	decorative?: boolean;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the separator element. */
export interface SeparatorProps
	extends
		SeparatorOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedSeparatorAttribute | keyof SeparatorOwnProps> {}

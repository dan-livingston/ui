import type { Snippet } from 'svelte';
import type { ClassValue, HTMLDialogAttributes } from 'svelte/elements';

/**
 * The viewport edge the drawer opens from. `start` and `end` follow the text direction: in
 * right-to-left text `start` is the right edge.
 */
export type DrawerSide = 'top' | 'bottom' | 'start' | 'end';

/**
 * Attributes Drawer sets on its element itself; consumers can't override them. `open` is its own
 * prop, which opens the drawer as a modal rather than in place, and `role` stays the native
 * `dialog`.
 */
type OwnedDrawerAttribute =
	'role' | 'aria-modal' | 'aria-labelledby' | 'children' | `bind:${string}`;

interface DrawerOwnProps {
	/** The drawer's title, which also gives it its accessible name. */
	heading: Snippet;
	children: Snippet;
	/** Shown under the heading and linked to the drawer as its accessible description. */
	description?: string;
	/** The accessible name of a close button in the drawer's corner. Without it, there's no such button. */
	closeLabel?: string;
	/**
	 * Whether the drawer is shown, as a modal: the rest of the page is inert until it closes, and a
	 * click on the page behind closes it.
	 */
	open?: boolean;
	onopenchange?: (open: boolean) => void;
	side?: DrawerSide;
	class?: ClassValue;
	ref?: HTMLDialogElement | null;
}

/** Every other attribute goes to the drawer. */
export interface DrawerProps
	extends DrawerOwnProps, Omit<HTMLDialogAttributes, OwnedDrawerAttribute | keyof DrawerOwnProps> {}

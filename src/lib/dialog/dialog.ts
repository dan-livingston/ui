import type { Snippet } from 'svelte';
import type { ClassValue, HTMLDialogAttributes } from 'svelte/elements';

/**
 * Attributes Dialog sets on its element itself; consumers can't override them. `open` is its own
 * prop, which opens the dialog as a modal rather than in place, and `role` stays the native
 * `dialog`: an alert dialog is a pattern of its own, in AlertDialog.
 */
type OwnedDialogAttribute =
	'role' | 'aria-modal' | 'aria-labelledby' | 'children' | `bind:${string}`;

interface DialogOwnProps {
	/** The dialog's title, which also gives it its accessible name. */
	heading: Snippet;
	/** The dialog's content. */
	children: Snippet;
	/** Shown under the heading and linked to the dialog as its accessible description. */
	description?: string;
	/** The accessible name of a close button in the dialog's corner. Without it, there's no such button. */
	closeLabel?: string;
	/** Whether the dialog is shown, as a modal: the rest of the page is inert until it closes. */
	open?: boolean;
	onopenchange?: (open: boolean) => void;
	class?: ClassValue;
	ref?: HTMLDialogElement | null;
}

/** Every other attribute goes to the dialog. */
export interface DialogProps
	extends DialogOwnProps, Omit<HTMLDialogAttributes, OwnedDialogAttribute | keyof DialogOwnProps> {}

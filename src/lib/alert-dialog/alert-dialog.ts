import type { Snippet } from 'svelte';
import type { ClassValue, HTMLDialogAttributes } from 'svelte/elements';

/**
 * Attributes AlertDialog sets on its element itself; consumers can't override them. `open` is its
 * own prop, which opens the dialog as a modal rather than in place.
 */
type OwnedAlertDialogAttribute =
	'role' | 'aria-modal' | 'aria-labelledby' | 'children' | `bind:${string}`;

interface AlertDialogOwnProps {
	/** The dialog's title, which also gives it its accessible name. */
	heading: Snippet;
	/** The alert message, shown under the heading and linked to the dialog as its accessible description. */
	description: string;
	/**
	 * The label of the button that closes the dialog without acting, such as Cancel. As the least
	 * destructive action it comes first, and takes focus when the dialog opens.
	 */
	cancelLabel: string;
	/** The buttons after the cancel button, such as the action the dialog asks to confirm. */
	actions?: Snippet;
	/** Whether the dialog is shown, as a modal: the rest of the page is inert until it closes. */
	open?: boolean;
	onopenchange?: (open: boolean) => void;
	class?: ClassValue;
	ref?: HTMLDialogElement | null;
}

/** Every other attribute goes to the dialog. */
export interface AlertDialogProps
	extends
		AlertDialogOwnProps,
		Omit<HTMLDialogAttributes, OwnedAlertDialogAttribute | keyof AlertDialogOwnProps> {}

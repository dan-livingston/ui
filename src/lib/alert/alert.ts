import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** Attributes Alert sets on its element itself; consumers can't override them. */
type OwnedAlertAttribute = 'role' | `bind:${string}`;

interface AlertOwnProps {
	/**
	 * The message. Screen readers announce it when it appears or changes, but not when it's on the
	 * page as it loads. Render nothing to keep the alert in place, taking no room, until there's a
	 * message.
	 */
	children: Snippet;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the alert element. */
export interface AlertProps
	extends
		AlertOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedAlertAttribute | keyof AlertOwnProps> {}

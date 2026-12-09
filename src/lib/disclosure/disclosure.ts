import type { Snippet } from 'svelte';
import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';

/** Attributes Disclosure sets on its button itself; consumers can't override them. */
type OwnedButtonAttribute =
	'type' | 'aria-expanded' | 'aria-controls' | 'children' | `bind:${string}`;

interface DisclosureOwnProps {
	/** The button's content, which also gives it its accessible name. */
	summary: Snippet;
	/** The content the button shows and hides. */
	children: Snippet;
	open?: boolean;
	onopenchange?: (open: boolean) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLButtonElement | null;
}

/** Every other attribute goes to the button. */
export interface DisclosureProps
	extends
		DisclosureOwnProps,
		Omit<HTMLButtonAttributes, OwnedButtonAttribute | keyof DisclosureOwnProps> {}

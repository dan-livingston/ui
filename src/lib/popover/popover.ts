import type { Snippet } from 'svelte';
import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';
import type { PopupAlign, PopupSide } from '../popup/popup.js';

export type PopoverSide = PopupSide;
export type PopoverAlign = PopupAlign;

/**
 * Attributes Popover sets on its button itself; consumers can't override them. `disabled` carries
 * the disabled state, so a consumer `aria-disabled` can't announce one the button doesn't honour.
 */
type OwnedPopoverAttribute =
	| 'type'
	| 'aria-haspopup'
	| 'aria-expanded'
	| 'aria-controls'
	| 'aria-pressed'
	| 'aria-disabled'
	| 'children'
	| `bind:${string}`;

interface PopoverOwnProps {
	/**
	 * The button's content, which also names the button, and the popover when it has no `heading`.
	 * For an icon alone, hide the icon from assistive technology and name the button with `aria-label`.
	 */
	trigger: Snippet;
	/** The popover's content. */
	children: Snippet;
	/** The popover's title, which then names it in place of the button. */
	heading?: Snippet;
	/** The accessible name of a close button in the popover's corner. Without it, there's no such button. */
	closeLabel?: string;
	/** Whether the popover is shown. The rest of the page stays usable while it is. */
	open?: boolean;
	onopenchange?: (open: boolean) => void;
	disabled?: boolean;
	side?: PopoverSide;
	align?: PopoverAlign;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLButtonElement | null;
}

/** Every other attribute goes to the button. */
export interface PopoverProps
	extends
		PopoverOwnProps,
		Omit<HTMLButtonAttributes, OwnedPopoverAttribute | keyof PopoverOwnProps> {}

import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { Orientation } from '../list-navigation/list-navigation.js';

export type ToolbarOrientation = Orientation;

/** Attributes Toolbar sets on its element itself; consumers can't override them. */
type OwnedToolbarAttribute =
	'role' | 'aria-orientation' | 'aria-label' | 'children' | `bind:${string}`;

interface ToolbarOwnProps {
	/**
	 * The toolbar's accessible name. Leave it out when the toolbar has a visible label, and pass
	 * that label's ID as `aria-labelledby` instead.
	 */
	label?: string;
	orientation?: ToolbarOrientation;
	/**
	 * The toolbar's controls. The arrow keys move between every one that can take focus, except
	 * those inside a popover. A control that uses the arrow keys itself, such as a text field,
	 * select, slider or radio button, keeps them, so they can't move on from it: put it last. A
	 * RadioGroup keeps them too, checking the radio they move to.
	 */
	children: Snippet;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the toolbar. */
export interface ToolbarProps
	extends
		ToolbarOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedToolbarAttribute | keyof ToolbarOwnProps> {}

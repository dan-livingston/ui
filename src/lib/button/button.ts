import type { Snippet } from 'svelte';
import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';

/**
 * Attributes Button sets on its element itself; consumers can't override them. `disabled` carries
 * the disabled state, so a consumer `aria-disabled` can't announce one the button doesn't honour.
 */
type OwnedButtonAttribute = 'aria-pressed' | 'aria-disabled' | `bind:${string}`;

/**
 * How much a button stands out: `primary` marks the main action on a screen, `danger` one that
 * destroys something, and `default` everything else.
 */
export type ButtonVariant = 'default' | 'primary' | 'danger';

interface ButtonOwnProps {
	/** The button's content, which also gives it its accessible name. */
	children: Snippet;
	/** Defaults to `button`, so a button inside a form doesn't submit it unless asked to. */
	type?: 'button' | 'submit' | 'reset';
	disabled?: boolean;
	/**
	 * Leave a toggle button on `default`: its pressed state fills it with the accent, as `primary`
	 * does, so either other variant would hide whether it is pressed.
	 */
	variant?: ButtonVariant;
	/**
	 * Makes this a toggle button, exposed through `aria-pressed`, that flips on activation.
	 * Leave it undefined for a plain button. Keep the content the same in both states.
	 */
	pressed?: boolean;
	onpressedchange?: (pressed: boolean) => void;
	class?: ClassValue;
	ref?: HTMLButtonElement | null;
}

/** Every other attribute goes to the button. */
export interface ButtonProps
	extends ButtonOwnProps, Omit<HTMLButtonAttributes, OwnedButtonAttribute | keyof ButtonOwnProps> {}

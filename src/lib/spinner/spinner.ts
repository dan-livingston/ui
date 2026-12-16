import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/**
 * Attributes Spinner sets on its element itself; consumers can't override them. A spinner's
 * progress is never known, so it owns the value attributes, keeping it indeterminate.
 */
type OwnedSpinnerAttribute =
	| 'children'
	| 'role'
	| 'aria-valuenow'
	| 'aria-valuemin'
	| 'aria-valuemax'
	| 'aria-valuetext'
	| `bind:${string}`;

interface SpinnerOwnProps {
	/** Shown beside the spinner, and names it. Without it, name the spinner with `aria-label`. */
	label?: string;
	class?: ClassValue;
	ref?: HTMLSpanElement | null;
}

/** Every other attribute goes to the spinner element. */
export interface SpinnerProps
	extends
		SpinnerOwnProps,
		Omit<HTMLAttributes<HTMLSpanElement>, OwnedSpinnerAttribute | keyof SpinnerOwnProps> {}

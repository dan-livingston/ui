import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** Attributes ProgressBar sets on its element itself; consumers can't override them. */
type OwnedProgressBarAttribute =
	| 'role'
	| 'aria-valuenow'
	| 'aria-valuemin'
	| 'aria-valuemax'
	| 'aria-valuetext'
	| `bind:${string}`;

interface ProgressBarOwnProps {
	/**
	 * How far the task has got, clamped to `min` and `max`. Leave it out while that isn't known, and
	 * the bar shows indeterminate progress, as it does for a value that isn't a finite number.
	 */
	value?: number;
	/** One that isn't a finite number falls back to 0. */
	min?: number;
	/** A `max` below `min` is raised to `min`; one that isn't a finite number falls back to 100. */
	max?: number;
	/** Shown above the bar, and names it. Without it, name the bar with `aria-label`. */
	label?: string;
	/**
	 * The progress in words, such as `"3 of 8 files"` or `"Loading…"`. Shown beside the label, and
	 * announced in place of the bare number.
	 */
	valueText?: string;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the progress bar element. */
export interface ProgressBarProps
	extends
		ProgressBarOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedProgressBarAttribute | keyof ProgressBarOwnProps> {}

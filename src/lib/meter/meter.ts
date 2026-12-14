import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** Attributes Meter sets on its element itself; consumers can't override them. */
type OwnedMeterAttribute =
	| 'role'
	| 'aria-valuenow'
	| 'aria-valuemin'
	| 'aria-valuemax'
	| 'aria-valuetext'
	| `bind:${string}`;

interface MeterOwnProps {
	/** Clamped to `min` and `max`. */
	value: number;
	/** One that isn't a finite number falls back to 0. */
	min?: number;
	/** A `max` below `min` is raised to `min`; one that isn't a finite number falls back to 100. */
	max?: number;
	/** Shown above the bar, and names the meter. Without it, name the meter with `aria-label`. */
	label?: string;
	/**
	 * The value in words, such as `"40 GB of 100 GB"`. Shown beside the label, and announced in
	 * place of the bare number.
	 */
	valueText?: string;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the meter element. */
export interface MeterProps
	extends
		MeterOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedMeterAttribute | keyof MeterOwnProps> {}

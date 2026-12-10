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
	min?: number;
	/** A `max` below `min` is raised to `min`. */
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

interface MeterRange {
	value: number;
	min: number;
	max: number;
	/** How far `value` is from `min` toward `max`, from 0 to 1. */
	fraction: number;
}

/**
 * The range a meter shows, made valid as the native `<meter>` makes it: `max` raised to `min`,
 * and `value` clamped between them, falling back to `min` when it isn't a finite number.
 */
export function meterRange(value: number, min: number, max: number): MeterRange {
	const top = Math.max(min, max);
	const clamped = Number.isFinite(value) ? Math.min(Math.max(value, min), top) : min;
	const fraction = top === min ? 0 : (clamped - min) / (top - min);
	return { value: clamped, min, max: top, fraction };
}

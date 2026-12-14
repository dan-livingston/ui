import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import type { NumberRange } from '../range/number-range.js';

/** Attributes NumberField sets on its input itself; consumers can't override them. */
type OwnedInputAttribute =
	| 'role'
	| 'type'
	| 'value'
	| 'aria-valuenow'
	| 'aria-valuemin'
	| 'aria-valuemax'
	| 'aria-invalid'
	| 'children'
	| `bind:${string}`;

interface NumberFieldOwnProps {
	label: string;
	/** Empty while undefined. The field shows a value outside `min` and `max` as it is. */
	value?: number;
	/** One that isn't a finite number counts as none. */
	min?: number;
	/** A `max` below `min` is raised to `min`; one that isn't a finite number counts as none. */
	max?: number;
	/**
	 * The gap between values, counted from `min`, or from 0 without one. Given one, a value the user
	 * types snaps to the nearest step when they leave the field; without one, the arrows move by 1,
	 * still counted from `min`, and any typed value stays. One that isn't a positive number counts as none.
	 */
	step?: number;
	/** How far Page Up and Page Down move. Defaults to ten steps, as does one that isn't a positive number. */
	pageStep?: number;
	/** Names the button that increases the value. The button isn't rendered without one. */
	incrementLabel?: string;
	/** Names the button that decreases the value. The button isn't rendered without one. */
	decrementLabel?: string;
	name?: string;
	form?: string;
	required?: boolean;
	description?: string;
	/** Marks the field invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	/** Called with the new value, undefined once the field holds no number. */
	onchange?: (value: number | undefined) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input, the element that takes focus. */
export interface NumberFieldProps
	extends
		NumberFieldOwnProps,
		Omit<HTMLInputAttributes, OwnedInputAttribute | keyof NumberFieldOwnProps> {}

/** The number `text` spells out in digits, with an optional sign, point and exponent, or undefined. */
export function parseNumber(text: string): number | undefined {
	if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text.trim())) return undefined;
	const number = Number(text);
	return Number.isFinite(number) ? number : undefined;
}

/** The text a number field shows for `value`. */
export const formatNumber = (value: number | undefined) =>
	value === undefined ? '' : String(value);

/**
 * The `inputmode` that brings up a phone keyboard with the keys the field needs: digits alone, digits
 * and a decimal point, or the full keyboard where a value may be negative, since numeric keypads
 * have no minus key.
 */
export function inputModeFor({ min, step, snaps }: NumberRange): 'numeric' | 'decimal' | 'text' {
	if (min === undefined || min < 0) return 'text';
	return snaps && Number.isInteger(step) && Number.isInteger(min) ? 'numeric' : 'decimal';
}

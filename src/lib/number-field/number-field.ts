import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import {
	clamp,
	lastStepAtOrBelow,
	nearestStep,
	stepAt,
	stepsFrom,
	validStep,
	type StepGrid
} from '../range/range.js';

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

export interface NumberRange {
	min?: number;
	/** With a given step, the highest value a step lands on, which is `max` itself only when a whole number of steps fits. */
	max?: number;
	step: number;
	/** Whether a step was given, so that a typed value snaps to it. */
	snaps: boolean;
}

/**
 * The range a number field moves through: a bound or step that isn't a finite number counts as
 * none, `max` is raised to `min`, and with a step given, `max` is lowered to the last step that fits.
 */
export function numberRange(low?: number, high?: number, gap?: number): NumberRange {
	const min = Number.isFinite(low) ? low : undefined;
	const step = validStep(gap ?? NaN, 1);
	const snaps = step === gap;
	let max = Number.isFinite(high) ? Math.max(high!, min ?? -Infinity) : undefined;
	if (snaps && max !== undefined) {
		const grid = gridOf({ min, step });
		max = lastStepAtOrBelow(max, grid);
	}
	return { min, max, step, snaps };
}

const gridOf = ({ min, step }: Pick<NumberRange, 'min' | 'step'>): StepGrid => ({
	min: min ?? 0,
	step
});

const within = (value: number, { min, max }: NumberRange) =>
	clamp(value, min ?? -Infinity, max ?? Infinity);

/** Whether `value` lies outside the range, which marks the field invalid, as a native number input is. */
export const outOfRange = (value: number | undefined, range: NumberRange) =>
	value !== undefined && within(value, range) !== value;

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
 * `value` moved within the range and, when the range has a step, to the nearest step, rounding one
 * halfway between two steps up.
 */
export function settle(value: number, range: NumberRange): number {
	const clamped = within(value, range);
	if (!range.snaps) return clamped;
	const grid = gridOf(range);
	return within(nearestStep(clamped, grid), range);
}

/**
 * The value `distance` from `value`, toward higher values when positive, landing on the step at or
 * before it in that direction, within the range. A value off the steps moves to the next one, as a
 * native number input's arrows do. It never moves against `distance`, even from a value outside the
 * range. An empty field starts from the step nearest 0 within the range, counting steps from `min`.
 */
export function stepBy(value: number | undefined, distance: number, range: NumberRange): number {
	if (value === undefined) return settle(0, { ...range, snaps: true });
	const grid = gridOf(range);
	const steps = stepsFrom(value + distance, grid);
	const landed = stepAt(distance > 0 ? Math.floor(steps) : Math.ceil(steps), grid);
	const next = within(landed, range);
	return distance > 0 ? Math.max(next, value) : Math.min(next, value);
}

interface KeyContext {
	range: NumberRange;
	pageStep: number;
}

/**
 * The value `key` moves a number field to from `value`, or undefined when the key doesn't move it.
 * Home and End move only to a bound the field has; without one they move the caret.
 */
export function valueForKey(
	key: string,
	value: number | undefined,
	{ range, pageStep }: KeyContext
): number | undefined {
	switch (key) {
		case 'ArrowUp':
			return stepBy(value, range.step, range);
		case 'ArrowDown':
			return stepBy(value, -range.step, range);
		case 'PageUp':
			return stepBy(value, pageStep, range);
		case 'PageDown':
			return stepBy(value, -pageStep, range);
		case 'Home':
			return range.min;
		case 'End':
			return range.max;
		default:
			return undefined;
	}
}

/**
 * The `inputmode` that brings up a phone keyboard with the keys the field needs: digits alone, digits
 * and a decimal point, or the full keyboard where a value may be negative, since numeric keypads
 * have no minus key.
 */
export function inputModeFor({ min, step, snaps }: NumberRange): 'numeric' | 'decimal' | 'text' {
	if (min === undefined || min < 0) return 'text';
	return snaps && Number.isInteger(step) && Number.isInteger(min) ? 'numeric' : 'decimal';
}

import {
	clamp,
	lastStepAtOrBelow,
	nearestStep,
	stepAt,
	stepsFrom,
	validStep,
	type StepGrid
} from './range.js';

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

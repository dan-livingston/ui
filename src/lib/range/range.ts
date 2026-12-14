export interface Bounds {
	min: number;
	max: number;
}

/**
 * Bounds made valid as native range controls such as `<meter>` and `<input type="range">` make
 * them: a bound that isn't a finite number falls back to its default, 0 or 100, and `max` is
 * raised to `min`.
 */
export function validBounds(low: number, high: number): Bounds {
	const min = Number.isFinite(low) ? low : 0;
	return { min, max: Math.max(min, Number.isFinite(high) ? high : 100) };
}

/** How far `value` is from `min` toward `max`, from 0 to 1, or 0 when they're equal. */
export function fractionOf(value: number, { min, max }: Bounds): number {
	return max === min ? 0 : (value - min) / (max - min);
}

/** `value` moved within `min` and `max`. */
export function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

export interface DisplayRange extends Bounds {
	value: number;
	/** How far `value` is from `min` toward `max`, from 0 to 1. */
	fraction: number;
}

/**
 * The range a display such as a meter or progress bar shows, made valid as the native `<meter>`
 * makes it: the bounds as `validBounds` makes them, and `value` clamped between them, falling back
 * to `min` when it isn't a finite number.
 */
export function displayRange(value: number, low: number, high: number): DisplayRange {
	const bounds = validBounds(low, high);
	const { min, max } = bounds;
	const clamped = Number.isFinite(value) ? clamp(value, min, max) : min;
	return { value: clamped, min, max, fraction: fractionOf(clamped, bounds) };
}

/** `step` when it's a positive number, otherwise `fallback`. */
export function validStep(step: number, fallback: number): number {
	return Number.isFinite(step) && step > 0 ? step : fallback;
}

/** The decimal places `value` is written with, so sums of steps can drop floating-point noise. */
function decimals(value: number): number {
	const [digits, exponent] = String(value).split('e');
	const places = digits.split('.')[1]?.length ?? 0;
	return Math.max(0, places - Number(exponent ?? 0));
}

/** A grid of values `step` apart, counted from `min`. */
export interface StepGrid {
	min: number;
	step: number;
}

/** `value` rounded to the decimal places of the grid's `min` and `step`. */
export function onStep(value: number, { min, step }: StepGrid): number {
	return Number(value.toFixed(Math.min(100, Math.max(decimals(min), decimals(step)))));
}

/** The value `count` whole steps from the grid's `min`, without floating-point noise. */
export function stepAt(count: number, grid: StepGrid): number {
	return onStep(grid.min + count * grid.step, grid);
}

/**
 * How many steps `value` is from the grid's `min`, possibly fractional. Rounding the quotient keeps
 * noise such as 0.3 / 0.1 = 2.9999999999999996 from losing a step to a later `Math.floor`.
 */
export function stepsFrom(value: number, { min, step }: StepGrid): number {
	return Number(((value - min) / step).toFixed(9));
}

/** The step nearest `value`, rounding a value halfway between two steps up. */
export const nearestStep = (value: number, grid: StepGrid) =>
	stepAt(Math.round(stepsFrom(value, grid)), grid);

/** The highest step at or below `value`. */
export const lastStepAtOrBelow = (value: number, grid: StepGrid) =>
	stepAt(Math.floor(stepsFrom(value, grid)), grid);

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

/** `step` when it's a positive number, otherwise `fallback`. */
export function validStep(step: number, fallback: number): number {
	return Number.isFinite(step) && step > 0 ? step : fallback;
}

import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import { clamp, fractionOf, validBounds } from '../range/range.js';

export type SliderOrientation = 'horizontal' | 'vertical';

/** Attributes Slider sets on its thumb itself; consumers can't override them. */
type OwnedThumbAttribute =
	| 'role'
	| 'tabindex'
	| 'aria-valuenow'
	| 'aria-valuemin'
	| 'aria-valuemax'
	| 'aria-valuetext'
	| 'aria-orientation'
	| 'aria-disabled'
	| 'aria-invalid'
	| 'children'
	| `bind:${string}`;

interface SliderOwnProps {
	label: string;
	/**
	 * Snapped to the nearest step within `min` and `max`. Without one, the slider starts halfway
	 * along, as a native range input does.
	 */
	value?: number;
	/** One that isn't a finite number falls back to 0. */
	min?: number;
	/** A `max` below `min` is raised to `min`; one that isn't a finite number falls back to 100. */
	max?: number;
	/** The gap between values, counted from `min`. One that isn't a positive number falls back to 1. */
	step?: number;
	/** How far Page Up and Page Down move. Defaults to a tenth of the range, in whole steps. */
	pageStep?: number;
	orientation?: SliderOrientation;
	/**
	 * The value in words, such as `"$40"` for 40. Shown beside the label, and announced in place of
	 * the bare number.
	 */
	valueText?: (value: number) => string;
	name?: string;
	form?: string;
	description?: string;
	/** Marks the slider invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	onchange?: (value: number) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the thumb, the element that takes focus. */
export interface SliderProps
	extends
		SliderOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedThumbAttribute | keyof SliderOwnProps> {}

export interface SliderRange {
	min: number;
	/** The highest value a step lands on, which is `max` itself only when a whole number of steps fits. */
	max: number;
	step: number;
}

/**
 * The range a slider moves through, made valid as the native range input makes it: a bound that
 * isn't a finite number falls back to its default, `max` is raised to `min`, a step that isn't a
 * positive number falls back to 1, and `max` is lowered to the last step that fits.
 */
export function sliderRange(low: number, high: number, gap: number): SliderRange {
	const { min, max: top } = validBounds(low, high);
	const step = Number.isFinite(gap) && gap > 0 ? gap : 1;
	// Rounding the quotient first keeps noise such as 0.3 / 0.1 = 2.9999999999999996 from losing a step.
	const steps = Math.floor(Number(((top - min) / step).toFixed(9)));
	return { min, step, max: onStep(min + steps * step, { min, step }) };
}

/** The decimal places `value` is written with, so sums of steps can drop floating-point noise. */
function decimals(value: number): number {
	const [digits, exponent] = String(value).split('e');
	const places = digits.split('.')[1]?.length ?? 0;
	return Math.max(0, places - Number(exponent ?? 0));
}

/** `value` rounded to the decimal places of the range's `min` and `step`. */
function onStep(value: number, { min, step }: Omit<SliderRange, 'max'>): number {
	return Number(value.toFixed(Math.min(100, Math.max(decimals(min), decimals(step)))));
}

/**
 * `value` moved to the nearest step within `range`, rounding a value halfway between two steps up,
 * as a native range input does. A value that isn't a finite number snaps from halfway along.
 */
export function snap(value: number, range: SliderRange): number {
	const { min, max, step } = range;
	const target = Number.isFinite(value) ? value : min + (max - min) / 2;
	const clamped = clamp(target, min, max);
	const snapped = onStep(min + Math.round((clamped - min) / step) * step, range);
	return Math.min(snapped, max);
}

/** The value at `fraction` of the way from `min` to `max`, snapped to a step. */
export function valueAt(fraction: number, range: SliderRange): number {
	return snap(range.min + fraction * (range.max - range.min), range);
}

/** The default distance Page Up and Page Down move: a tenth of the range, at least one step. */
export function defaultPageStep({ min, max, step }: SliderRange): number {
	return Math.max(step, Math.round((max - min) / 10 / step) * step);
}

interface KeyContext {
	range: SliderRange;
	pageStep: number;
	orientation: SliderOrientation;
	/**
	 * The slider's computed `direction`, which decides which way the left and right arrows move a
	 * horizontal slider.
	 */
	direction: string;
}

/**
 * The value `key` moves the slider to from `value`, or undefined when the key doesn't move it.
 * Up and Right increase it, except that a horizontal slider in right-to-left text, whose end is
 * at the left, swaps Left and Right. A vertical track has no left or right end, so it never swaps.
 */
export function valueForKey(
	key: string,
	value: number,
	{ range, pageStep, orientation, direction }: KeyContext
): number | undefined {
	const swapped = orientation === 'horizontal' && direction === 'rtl';
	const forward = swapped ? 'ArrowLeft' : 'ArrowRight';
	const backward = swapped ? 'ArrowRight' : 'ArrowLeft';
	switch (key) {
		case 'ArrowUp':
		case forward:
			return snap(value + range.step, range);
		case 'ArrowDown':
		case backward:
			return snap(value - range.step, range);
		case 'PageUp':
			return snap(value + pageStep, range);
		case 'PageDown':
			return snap(value - pageStep, range);
		case 'Home':
			return range.min;
		case 'End':
			return range.max;
		default:
			return undefined;
	}
}

export interface TrackBox {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

/**
 * How far a pointer at (`x`, `y`) is along a track occupying `box`, from 0 at the start, where
 * `min` sits, to 1 at the end: the inline start for a horizontal slider, the bottom for a vertical
 * one. A pointer beyond either end counts as at it.
 */
export function fractionAtPoint(
	x: number,
	y: number,
	box: TrackBox,
	orientation: SliderOrientation,
	direction: string
): number {
	const along =
		orientation === 'vertical'
			? fractionOf(y, { min: box.bottom, max: box.top })
			: direction === 'rtl'
				? fractionOf(x, { min: box.right, max: box.left })
				: fractionOf(x, { min: box.left, max: box.right });
	return clamp(along, 0, 1);
}

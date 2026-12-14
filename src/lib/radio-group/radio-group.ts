import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import {
	arrowSteps,
	nextEnabledIndex,
	valuesIn,
	type LabelledItem,
	type NavigableItem,
	type Orientation
} from '../list-navigation/list-navigation.js';

export interface RadioGroupOption extends LabelledItem {
	/** Shown under the option's label, and linked to its radio through `aria-describedby`. */
	description?: string;
}

export type RadioGroupOrientation = Orientation;

/** `value` when it names one of `options`, which then shows it checked, and otherwise undefined. */
export const checkedValue = (
	options: readonly LabelledItem[],
	value: string | undefined
): string | undefined => valuesIn(options, value === undefined ? [] : [value], false)[0];

/**
 * The index of the radio `key` moves to from the one at `from`: Down and the arrow pointing toward
 * the end of the line go to the next enabled radio, Up and the other arrow to the previous one,
 * wrapping around the ends, whichever way the group is laid out. `direction`, a computed
 * `direction`, swaps Left and Right in right-to-left text. Undefined when the key doesn't move;
 * -1 when every radio is disabled.
 */
export function radioIndex(
	options: readonly NavigableItem[],
	from: number,
	key: string,
	direction: string
): number | undefined {
	const step =
		arrowSteps('vertical', direction).get(key) ?? arrowSteps('horizontal', direction).get(key);
	return step === undefined ? undefined : nextEnabledIndex(options, from, step);
}

/** Attributes RadioGroup sets on its group itself; consumers can't override them. */
type OwnedGroupAttribute =
	| 'role'
	| 'aria-orientation'
	| 'aria-disabled'
	| 'aria-invalid'
	| 'aria-required'
	| 'children'
	| `bind:${string}`;

interface RadioGroupOwnProps {
	label: string;
	/** Option values must be unique. */
	options: RadioGroupOption[];
	/** A value that names no option checks no radio, and the form submits nothing for it. */
	value?: string;
	/** Lays the radios out in a column or a row. The arrow keys move along either way. */
	orientation?: RadioGroupOrientation;
	name?: string;
	form?: string;
	/** Blocks submission until an option is checked, showing the browser's message as the error. */
	required?: boolean;
	description?: string;
	/** Marks the group invalid and shows this message. It doesn't block submission. */
	error?: string;
	disabled?: boolean;
	/**
	 * Renders an option's content in place of its label. It all becomes the radio's name, and a
	 * radio's content is hidden from assistive technology as anything but text, so keep links and
	 * other controls out of it.
	 */
	option?: Snippet<[RadioGroupOption]>;
	onchange?: (value: string | undefined) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the group, the element that carries the radiogroup role. */
export interface RadioGroupProps
	extends
		RadioGroupOwnProps,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedGroupAttribute | keyof RadioGroupOwnProps> {}

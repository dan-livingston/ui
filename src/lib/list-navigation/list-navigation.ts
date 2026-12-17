/** An item a keyboard user can move between, skipping it while it's disabled. */
export interface NavigableItem {
	disabled?: boolean;
}

/** `count` navigable items, none disabled, for a list whose items can always take focus. */
export const enabledItems = (count: number): NavigableItem[] =>
	Array.from({ length: count }, () => ({}));

/** A navigable item that stands for a value. */
export interface ValuedItem extends NavigableItem {
	value: string;
}

/** A valued item shown by its label, such as an option or a tab. */
export interface LabelledItem extends ValuedItem {
	label: string;
}

/** How stepping past the last item, or before the first, behaves. */
export interface StepOptions {
	/**
	 * Whether a step past either end continues from the other. When false it stops at the last
	 * enabled item that way. Defaults to true.
	 */
	wrap?: boolean;
}

/**
 * Returns the index of the next enabled item after `from` in the direction of `step`, wrapping
 * around the ends unless `wrap` is false, or -1 if every item is disabled. When `wrap` is false,
 * returns `from` if no enabled item lies past it that way. Pass `from` = -1 to start from the edge
 * that `step` points away from.
 */
export function nextEnabledIndex(
	items: readonly NavigableItem[],
	from: number,
	step: 1 | -1,
	{ wrap = true }: StepOptions = {}
): number {
	const count = items.length;
	const start = from === -1 && step === -1 ? count : from;

	for (let offset = 1; offset <= count; offset++) {
		const index = start + step * offset;
		if (!wrap && (index < 0 || index >= count)) return from;
		const wrapped = ((index % count) + count) % count;
		if (!items[wrapped].disabled) return wrapped;
	}

	return -1;
}

/**
 * The values of the items `value` names, in item order. Unless `multiple`, only the first item it
 * names counts. Disabled items count too.
 */
export function valuesIn(
	items: readonly ValuedItem[],
	value: readonly string[],
	multiple: boolean
): string[] {
	const named = items.filter((item) => value.includes(item.value)).map((item) => item.value);
	return multiple ? named : named.slice(0, 1);
}

/** Whether two lists of values hold the same values in the same order. */
export const sameValues = (a: readonly string[], b: readonly string[]) =>
	a.length === b.length && a.every((value, index) => value === b[index]);

/**
 * `values` with `item`'s value removed when it's there, and otherwise added, in item order.
 */
export function toggledValue(
	items: readonly ValuedItem[],
	values: readonly string[],
	item: ValuedItem
): string[] {
	if (values.includes(item.value)) return values.filter((value) => value !== item.value);
	return valuesIn(items, [...values, item.value], true);
}

/**
 * `values` with `item` toggled, in a set of items that holds one value at most, or several when
 * `multiple`. Unless `multiple`, `item` becomes the only value, or, when it already was, none is;
 * with it, `item` is added or removed, in item order.
 */
export function toggledSelection(
	items: readonly ValuedItem[],
	values: readonly string[],
	item: ValuedItem,
	multiple: boolean
): string[] {
	if (!multiple && !values.includes(item.value)) return [item.value];
	return toggledValue(items, values, item);
}

/**
 * The index of the first enabled item one of `values` names, or of the first enabled item when
 * they name none, or only disabled ones; -1 when every item is disabled.
 */
export function firstSelectedIndex(
	items: readonly ValuedItem[],
	values: readonly string[]
): number {
	const index = items.findIndex((item) => !item.disabled && values.includes(item.value));
	return index === -1 ? nextEnabledIndex(items, -1, 1) : index;
}

/**
 * The index of the item `value` names, or of the first enabled item when it names none or a
 * disabled one; -1 when every item is disabled.
 */
export function selectedIndex(items: readonly ValuedItem[], value: string | undefined): number {
	return firstSelectedIndex(items, value === undefined ? [] : [value]);
}

/**
 * The index of the item `key` moves focus to from the item at `from`: Home and End go to the first
 * and last enabled item, and a key `steps` maps to a step moves that way, skipping disabled items
 * and wrapping around the ends unless `wrap` is false. Undefined when the key doesn't move focus;
 * -1 when every item is disabled.
 */
export function navigatedIndex(
	items: readonly NavigableItem[],
	from: number,
	key: string,
	steps: ReadonlyMap<string, 1 | -1>,
	options?: StepOptions
): number | undefined {
	if (key === 'Home') return nextEnabledIndex(items, -1, 1);
	if (key === 'End') return nextEnabledIndex(items, -1, -1);
	const step = steps.get(key);
	return step === undefined ? undefined : nextEnabledIndex(items, from, step, options);
}

/** The axis a list of items runs along. */
export type Orientation = 'horizontal' | 'vertical';

type Steps = ReadonlyMap<string, 1 | -1>;

const vertical: Steps = new Map([
	['ArrowDown', 1],
	['ArrowUp', -1]
]);
const horizontal: Steps = new Map([
	['ArrowRight', 1],
	['ArrowLeft', -1]
]);
const horizontalRtl: Steps = new Map([
	['ArrowLeft', 1],
	['ArrowRight', -1]
]);

const orientedSteps: Record<`${Orientation | 'both'}-${'ltr' | 'rtl'}`, Steps> = {
	'horizontal-ltr': horizontal,
	'horizontal-rtl': horizontalRtl,
	'vertical-ltr': vertical,
	'vertical-rtl': vertical,
	'both-ltr': new Map([...vertical, ...horizontal]),
	'both-rtl': new Map([...vertical, ...horizontalRtl])
};

/**
 * The arrow keys that step forward and back along a list laid out in `orientation`, for
 * `navigatedIndex`. Down steps forward and Up back. Along a horizontal line the arrow pointing
 * toward its end steps forward, so `direction`, a computed `direction`, swaps Left and Right in
 * right-to-left text; a vertical list, which has no line to mirror, needs none. `both` takes the
 * arrows of either axis, for a list whose keys don't depend on how it's laid out.
 */
export function arrowSteps(orientation: 'vertical'): Steps;
export function arrowSteps(orientation: Orientation | 'both', direction: string): Steps;
export function arrowSteps(orientation: Orientation | 'both', direction = 'ltr'): Steps {
	return orientedSteps[`${orientation}-${direction === 'rtl' ? 'rtl' : 'ltr'}`];
}

/**
 * The index `key` moves focus to from the item at `from`, in a list that runs along `orientation`:
 * the arrows along it step, skipping disabled items and wrapping around the ends, and Home and End
 * go to either end. Undefined when the key doesn't move focus. In a horizontal list the arrow
 * pointing toward the end of the line moves forward, so `direction` swaps them in right-to-left
 * text.
 */
export function orientedIndex(
	items: readonly NavigableItem[],
	from: number,
	key: string,
	orientation: Orientation,
	direction: string
): number | undefined {
	return navigatedIndex(items, from, key, arrowSteps(orientation, direction));
}

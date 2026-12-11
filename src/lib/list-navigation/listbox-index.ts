import { nextEnabledIndex, type NavigableItem } from './list-navigation.js';

/** How many options Page Up and Page Down move past. */
const pageSize = 10;

/** The next enabled option from `from` in the direction of `step`, staying put at either end. */
function stepIndex(options: readonly NavigableItem[], from: number, step: 1 | -1): number {
	for (let index = from + step; index >= 0 && index < options.length; index += step) {
		if (!options[index].disabled) return index;
	}
	return from;
}

/**
 * The index of the option `key` moves the highlight to from the option at `from`, in a vertical
 * listbox: the arrows and Page Down and Page Up step, skipping disabled options without wrapping,
 * and Home and End go to the first and last enabled option. Undefined when the key doesn't move it.
 */
export function listboxIndex(
	options: readonly NavigableItem[],
	from: number,
	key: string
): number | undefined {
	switch (key) {
		case 'ArrowDown':
			return stepIndex(options, from, 1);
		case 'ArrowUp':
			return stepIndex(options, from, -1);
		case 'Home':
			return nextEnabledIndex(options, -1, 1);
		case 'End':
			return nextEnabledIndex(options, -1, -1);
		case 'PageDown':
		case 'PageUp': {
			const step = key === 'PageDown' ? 1 : -1;
			let index = from;
			for (let moved = 0; moved < pageSize; moved++) index = stepIndex(options, index, step);
			return index;
		}
		default:
			return undefined;
	}
}

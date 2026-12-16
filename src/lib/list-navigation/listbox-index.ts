import {
	arrowSteps,
	navigatedIndex,
	nextEnabledIndex,
	type NavigableItem
} from './list-navigation.js';

/** How many options Page Up and Page Down move past. */
const pageSize = 10;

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
	if (key !== 'PageDown' && key !== 'PageUp') {
		return navigatedIndex(options, from, key, arrowSteps('vertical'), { wrap: false });
	}
	const step = key === 'PageDown' ? 1 : -1;
	let index = from;
	for (let moved = 0; moved < pageSize; moved++) {
		index = nextEnabledIndex(options, index, step, { wrap: false });
	}
	return index;
}

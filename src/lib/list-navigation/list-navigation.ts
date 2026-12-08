/** An item a keyboard user can move between, skipping it while it's disabled. */
export interface NavigableItem {
	disabled?: boolean;
}

/**
 * Returns the index of the next enabled item after `from` in the direction of `step`,
 * wrapping around the ends, or -1 if every item is disabled.
 * Pass `from` = -1 to start from the edge that `step` points away from.
 */
export function nextEnabledIndex(
	items: readonly NavigableItem[],
	from: number,
	step: 1 | -1
): number {
	const count = items.length;
	const start = from === -1 && step === -1 ? count : from;

	for (let offset = 1; offset <= count; offset++) {
		const index = (((start + step * offset) % count) + count) % count;
		if (!items[index].disabled) return index;
	}

	return -1;
}

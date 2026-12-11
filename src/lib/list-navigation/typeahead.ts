import type { LabelledItem } from './list-navigation.js';

/**
 * The index of the item typing `query` moves to, starting from the item at `from`, or -1 when no
 * enabled item's label starts with it. Repeating one character cycles through the items that
 * start with it, as a native select does; a longer query stays on the current item while it still
 * matches.
 */
export function typeaheadIndex(
	items: readonly Pick<LabelledItem, 'label' | 'disabled'>[],
	query: string,
	from: number
): number {
	if (query === '') return -1;
	const normalized = query.toLocaleLowerCase();
	const repeated = [...normalized].every((character) => character === normalized[0]);
	const search = repeated ? normalized[0] : normalized;
	const start = repeated ? from + 1 : Math.max(from, 0);
	const count = items.length;

	for (let offset = 0; offset < count; offset++) {
		const item = items[(start + offset) % count];
		if (!item.disabled && item.label.toLocaleLowerCase().startsWith(search)) {
			return (start + offset) % count;
		}
	}
	return -1;
}

/** Whether `event` is a key that types a character, which typeahead searches with. */
export function isPrintableKey(event: KeyboardEvent): boolean {
	return [...event.key].length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

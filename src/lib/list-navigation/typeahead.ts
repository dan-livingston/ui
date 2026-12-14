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

/**
 * The items as the arrow keys and typeahead see them: each by its label, none disabled, so a
 * keyboard user can find disabled ones too.
 */
export const labelsOf = (list: readonly { label: string }[]) =>
	list.map(({ label }) => ({ label }));

/** Whether `event` is a key that types a character, which typeahead searches with. */
export function isPrintableKey(event: KeyboardEvent): boolean {
	return [...event.key].length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

/** How long after the last keystroke typeahead starts a new search, as in a native select. */
const typeaheadTimeout = 500;

/** The characters typed into a typeahead search so far, which a pause in typing clears. */
export function typeaheadQuery() {
	let typed = '';
	let timer: ReturnType<typeof setTimeout> | undefined;
	return {
		/** Adds `character` to the search, restarting the pause, and returns the search so far. */
		type(character: string): string {
			clearTimeout(timer);
			typed += character;
			timer = setTimeout(() => (typed = ''), typeaheadTimeout);
			return typed;
		},
		/** Whether a search is under way, so a Space typed now belongs to it. */
		get typing(): boolean {
			return typed !== '';
		},
		/**
		 * Whether `event` types into the search: a printable key, except a Space that starts one, which
		 * the control keeps for itself, so a query such as "Sri Lanka" can still hold one.
		 */
		types(event: KeyboardEvent): boolean {
			return isPrintableKey(event) && (event.key !== ' ' || typed !== '');
		}
	};
}

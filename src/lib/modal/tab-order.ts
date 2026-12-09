/** How many of the dialog's tabbable elements come before focus, and how many after it. */
export interface FocusPosition {
	before: number;
	after: number;
}

/** An element that can take focus from Tab, as `tabOrder` sees it. */
export interface TabCandidate {
	tabIndex: number;
	/** A named radio button's `name`; a group of them is one tab stop. */
	radioGroup?: string;
	checked?: boolean;
}

/**
 * The tab stops among `candidates`, given in document order, in the order Tab visits them: positive
 * `tabindex` first, ascending, then the rest. A radio group is one stop, at its checked radio or,
 * with none checked, its first.
 */
export function tabOrder<T extends TabCandidate>(candidates: T[]): T[] {
	const stops = candidates.filter((candidate) => {
		if (candidate.radioGroup === undefined) return true;
		const group = candidates.filter((other) => other.radioGroup === candidate.radioGroup);
		return (group.find((radio) => radio.checked) ?? group[0]) === candidate;
	});
	const positive = stops
		.filter((stop) => stop.tabIndex > 0)
		.sort((a, b) => a.tabIndex - b.tabIndex);
	return [...positive, ...stops.filter((stop) => stop.tabIndex <= 0)];
}

/**
 * Where Tab moves focus so it cycles within the dialog: the index of the tab stop to focus, or `null`
 * to keep focus where it is because there are none. The dialog moves every Tab itself rather than
 * leaving the ones that stay inside to the browser, since WebKit's own order can differ and leave
 * the dialog: it puts unnamed radios in one group and skips `<video controls>`.
 */
export function nextTabStop(
	{ before, after }: FocusPosition,
	count: number,
	backward: boolean
): number | null {
	if (count === 0) return null;
	if (backward) return before === 0 ? count - 1 : before - 1;
	return after === 0 ? 0 : count - after;
}

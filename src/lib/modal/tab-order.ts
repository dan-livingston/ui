/** How many of the dialog's tabbable elements come before focus, and how many after it. */
export interface FocusPosition {
	before: number;
	after: number;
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

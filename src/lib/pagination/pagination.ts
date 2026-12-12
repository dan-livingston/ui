import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import { clamp } from '../range/range.js';

/** A page number, or a gap standing for the pages hidden between two shown ones. */
export type PaginationEntry = number | 'start-ellipsis' | 'end-ellipsis';

const range = (from: number, to: number) =>
	Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);

const wholeCount = (value: number) => Math.max(0, Math.floor(value));

/** The last page of `count` pages: there's always at least one. */
export const lastPage = (count: number) => Math.max(1, Math.floor(count));

/** `page`, moved onto the nearest of the pages from 1 to `count`. */
export const clampPage = (page: number, count: number) =>
	clamp(Math.floor(page), 1, lastPage(count));

/**
 * The pages to show around `page`: `boundaryCount` at each end, `siblingCount` on each side of
 * `page`, and an ellipsis for each run of pages left out. A gap of a single page shows that page
 * instead, so every page count gives the same number of entries, and the controls after them
 * never move as the page changes.
 */
export function paginationEntries(
	page: number,
	count: number,
	{ siblingCount, boundaryCount }: { siblingCount: number; boundaryCount: number }
): PaginationEntry[] {
	const last = lastPage(count);
	const current = clampPage(page, count);
	const siblings = wholeCount(siblingCount);
	const boundaries = wholeCount(boundaryCount);
	// Both ends, the current page with its siblings, and a slot on each side for a gap.
	const slots = 2 * boundaries + 2 * siblings + 3;
	if (last <= slots) return range(1, last);

	const start = range(1, boundaries);
	const end = range(last - boundaries + 1, last);
	if (current - siblings <= boundaries + 2) {
		return [...range(1, slots - boundaries - 1), 'end-ellipsis', ...end];
	}
	if (current + siblings >= last - boundaries - 1) {
		return [...start, 'start-ellipsis', ...range(last - (slots - boundaries - 2), last)];
	}
	return [
		...start,
		'start-ellipsis',
		...range(current - siblings, current + siblings),
		'end-ellipsis',
		...end
	];
}

/** Writes page numbers in `locale`'s digits, ungrouped: they name pages rather than count them. */
export function pageNumberFormat(locale: string): (page: number) => string {
	const format = new Intl.NumberFormat(locale, { useGrouping: false });
	return (page) => format.format(page);
}

/**
 * `svelte/elements` has no type of its own for `nav`, which takes the global attributes. The name
 * tells readers, and the docs' API reference, which element the attributes go to.
 */
type HTMLNavAttributes = HTMLAttributes<HTMLElement>;

/**
 * Attributes Pagination sets on its element itself; consumers can't override them. `label` gives
 * the landmark its name, so it owns `aria-label`.
 */
type OwnedPaginationAttribute = 'children' | 'aria-label' | `bind:${string}`;

interface PaginationOwnProps {
	/** The number of pages. Fewer than one shows a single page. */
	count: number;
	/** The current page, from 1 to `count`. */
	page?: number;
	/**
	 * Names the navigation landmark, such as `"Pagination"`, to tell it apart from the page's other
	 * navigation. Not shown.
	 */
	label: string;
	previousLabel: string;
	nextLabel: string;
	/**
	 * Names each page's control for assistive technology, such as "Page 3", from its number as shown
	 * in `locale`'s digits. Include that number, the control's visible text, so speech input users
	 * can say it. Without it, the number alone names the control.
	 */
	pageLabel?: (page: string) => string;
	/**
	 * The URL of each page. With it, every control is a link, which works before JavaScript loads,
	 * and `page` should follow the URL: following a link never changes `page` or calls `onchange`.
	 */
	href?: (page: number) => string;
	/** How many pages to show on each side of the current page. */
	siblingCount?: number;
	/** How many pages to show at each end. */
	boundaryCount?: number;
	/** The BCP 47 language tag whose digits write the page numbers, such as `fr` or `ar-EG`. */
	locale?: string;
	/** Called with the new page when a button changes it. */
	onchange?: (page: number) => void;
	class?: ClassValue;
	ref?: HTMLElement | null;
}

/** Every other attribute goes to the `nav` element. */
export interface PaginationProps
	extends
		PaginationOwnProps,
		Omit<HTMLNavAttributes, OwnedPaginationAttribute | keyof PaginationOwnProps> {}

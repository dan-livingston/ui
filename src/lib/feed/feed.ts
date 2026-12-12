import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/** An article in a feed. Values must be unique. */
export interface FeedItem {
	value: string;
}

/**
 * The IDs an article's content puts on its parts: `label` on what tells it apart from the others,
 * such as its heading, and `description` on its main content.
 */
export interface FeedArticleIds {
	label: string;
	description: string;
}

/**
 * The index of the article `key` moves focus to from the article at `from`, among `count`
 * articles, or undefined when the key doesn't move focus. Focus stops at either end.
 */
export function articleIndexForKey(count: number, from: number, key: string): number | undefined {
	const to = key === 'PageDown' ? from + 1 : key === 'PageUp' ? from - 1 : undefined;
	return to !== undefined && to >= 0 && to < count ? to : undefined;
}

/** The `aria-setsize` of each article: the total when known, and -1 when not. */
export const setSizeOf = (total: number | undefined): number => total ?? -1;

/** Whether the feed asks for more articles: never while busy, or once it holds `total`. */
export const wantsMore = (count: number, total: number | undefined, busy: boolean): boolean =>
	!busy && (total === undefined || count < total);

/** Attributes Feed sets on its element itself; consumers can't override them. */
type OwnedFeedAttribute = 'role' | 'aria-busy' | 'aria-label' | 'children' | `bind:${string}`;

interface FeedOwnProps<T extends FeedItem> {
	/**
	 * The articles loaded so far, in order, starting from the feed's first: each article's position
	 * counts from it.
	 */
	items: T[];
	/**
	 * Renders an article's content. Put `ids.label` on the element that tells it apart, such as its
	 * heading, and `ids.description` on its main content: they name and describe the article.
	 */
	article: Snippet<[T, FeedArticleIds]>;
	/**
	 * The feed's accessible name. Leave it out when the feed has a visible label, and pass that
	 * label's ID as `aria-labelledby` instead.
	 */
	label?: string;
	/**
	 * How many articles the feed holds once every one is loaded. Leave it out while that's unknown:
	 * articles then report their set size as -1, and `onloadmore` is called with no end.
	 */
	total?: number;
	/**
	 * Marks the feed `aria-busy` while articles are added or removed, so assistive technology waits
	 * for the update to finish. Set it back to false once they are.
	 */
	busy?: boolean;
	/**
	 * Called when the last article scrolls into view, to load the next ones. Not called while
	 * `busy`, or once `items` holds `total` articles.
	 */
	onloadmore?: () => void;
	class?: ClassValue;
	ref?: HTMLDivElement | null;
}

/** Every other attribute goes to the feed. */
export interface FeedProps<T extends FeedItem = FeedItem>
	extends
		FeedOwnProps<T>,
		Omit<HTMLAttributes<HTMLDivElement>, OwnedFeedAttribute | keyof FeedOwnProps<T>> {}

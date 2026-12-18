import type { ClassValue, HTMLAttributes } from 'svelte/elements';

/**
 * A key as it's shown. A key whose label reads poorly aloud, such as `⌘`, takes the `name` a
 * screen reader reads in its place.
 */
export type KbdKey = string | { label: string; name: string };

/** `<kbd>` has no element interface of its own, so this names the element for the API reference. */
type HTMLKbdAttributes = HTMLAttributes<HTMLElement>;

/** Attributes Kbd sets on its element itself; consumers can't override them. */
type OwnedKbdAttribute = 'children' | `bind:${string}`;

interface KbdOwnProps {
	// An array rather than children: only separate keys can each be a nested `<kbd>`, and each
	// take a spoken name.
	/**
	 * The keys pressed together, in order, such as `['Ctrl', 'K']`. Pass the spelling of the
	 * user's platform: the server can't know it, so render one spelling first and switch once
	 * mounted, as the docs show.
	 */
	keys: KbdKey[];
	class?: ClassValue;
	ref?: HTMLElement | null;
}

/** Every other attribute goes to the outer `<kbd>`. */
export interface KbdProps
	extends KbdOwnProps, Omit<HTMLKbdAttributes, OwnedKbdAttribute | keyof KbdOwnProps> {}

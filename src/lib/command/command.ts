import type { Snippet } from 'svelte';
import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import type { LabelledItem } from '../list-navigation/list-navigation.js';
import { textContains } from '../list-navigation/text-match.js';

/** An action the user can find and run, reported through `onselect`. */
export interface CommandItem extends LabelledItem {
	type?: 'item';
	/** More words the item is found by, such as synonyms, which the default filter matches too. */
	keywords?: string[];
}

/** A set of items shown under a heading, which also names the group for assistive technology. */
export interface CommandGroup {
	type: 'group';
	label: string;
	items: CommandItem[];
}

/** Anything the list holds. */
export type CommandEntry = CommandItem | CommandGroup;

export type CommandFilter = (item: CommandItem, query: string) => boolean;

/** Matches an item whose label or one of whose keywords contains the query, ignoring case. */
export const labelOrKeywordContains: CommandFilter = (item, query) =>
	[item.label, ...(item.keywords ?? [])].some((text) => textContains(text, query));

/**
 * A run of the items a query leaves visible, in list order: the matches in one group, or
 * consecutive matches outside any group. `key` is the index of its first entry, and `start` the
 * index of its first item among all the visible items.
 */
export interface CommandSection {
	key: number;
	group?: CommandGroup;
	items: CommandItem[];
	start: number;
}

/** The sections of `entries` that hold an item `filter` matches with `query`. */
export function visibleSections(
	entries: readonly CommandEntry[],
	query: string,
	filter: CommandFilter
): CommandSection[] {
	const sections: CommandSection[] = [];
	let start = 0;
	let loose: CommandSection | undefined;

	entries.forEach((entry, key) => {
		if (entry.type === 'group') {
			loose = undefined;
			const items = entry.items.filter((item) => filter(item, query));
			if (items.length === 0) return;
			sections.push({ key, group: entry, items, start });
			start += items.length;
			return;
		}
		if (!filter(entry, query)) return;
		if (!loose) {
			loose = { key, items: [], start };
			sections.push(loose);
		}
		loose.items.push(entry);
		start += 1;
	});

	return sections;
}

/**
 * Attributes Command sets on its input itself; consumers can't override them. A command palette
 * submits nothing and has no disabled state, so `name`, `form` and `disabled` are owned too.
 */
type OwnedInputAttribute =
	| 'type'
	| 'name'
	| 'form'
	| 'disabled'
	| 'role'
	| 'autocomplete'
	| 'value'
	| 'aria-autocomplete'
	| 'aria-expanded'
	| 'aria-controls'
	| 'aria-activedescendant'
	| 'children'
	| `bind:${string}`;

interface CommandOwnProps {
	/** Names the input and the list. */
	label: string;
	/** Item values must be unique, across groups too. */
	items: CommandEntry[];
	/** The text typed into the input, which filters the items. */
	query?: string;
	placeholder?: string;
	filter?: CommandFilter;
	item?: Snippet<[CommandItem]>;
	/** Shown when the query matches no items; receives the query. */
	empty?: Snippet<[string]>;
	/** Runs when the user picks an item, with Enter or a click. */
	onselect?: (item: CommandItem) => void;
	/** Applied to the root element. */
	class?: ClassValue;
	/** Applied to the root element. */
	style?: string;
	ref?: HTMLInputElement | null;
}

/** Every other attribute goes to the input. */
export interface CommandProps
	extends CommandOwnProps, Omit<HTMLInputAttributes, OwnedInputAttribute | keyof CommandOwnProps> {}

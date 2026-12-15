import type { CommandEntry, CommandFilter } from '#lib';

/**
 * Commands for command palette tests: two loose items before two groups, a keyword that matches
 * no label, two labels that start alike, and a disabled item.
 */
export const commands: CommandEntry[] = [
	{ value: 'new-file', label: 'New file' },
	{ value: 'open-file', label: 'Open file', keywords: ['browse'] },
	{
		type: 'group',
		label: 'Edit',
		items: [
			{ value: 'copy', label: 'Copy' },
			{ value: 'cut', label: 'Cut', disabled: true },
			{ value: 'paste', label: 'Paste' }
		]
	},
	{
		type: 'group',
		label: 'View',
		items: [
			{ value: 'zoom-in', label: 'Zoom in' },
			{ value: 'zoom-out', label: 'Zoom out' }
		]
	}
];

/** A filter that matches only labels starting with the query, case and all. */
export const startsWith: CommandFilter = (item, query) => item.label.startsWith(query);

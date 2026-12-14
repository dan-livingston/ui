import type { TreeViewNode } from '#lib';

/**
 * A folder tree for tree view tests: nested parents, an empty folder, a disabled folder with a
 * child, and files at the root.
 */
export const files: TreeViewNode[] = [
	{
		value: 'documents',
		label: 'Documents',
		children: [
			{
				value: 'reports',
				label: 'Reports',
				children: [
					{ value: 'q1', label: 'Q1.pdf' },
					{ value: 'q2', label: 'Q2.pdf' }
				]
			},
			{ value: 'notes', label: 'Notes.txt' }
		]
	},
	{
		value: 'music',
		label: 'Music',
		disabled: true,
		children: [{ value: 'album', label: 'Album' }]
	},
	{ value: 'photos', label: 'Photos', children: [] },
	{ value: 'readme', label: 'README.md' }
];

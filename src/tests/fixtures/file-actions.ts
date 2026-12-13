import type { ContextMenuEntry } from '#lib';

/**
 * A file’s menu for context menu and menu button tests: a submenu, separators, checkbox and radio items,
 * two items starting with the same letter, and disabled items, one of them opening a submenu.
 */
export const fileActions: ContextMenuEntry[] = [
	{ value: 'open', label: 'Open' },
	{
		value: 'open-with',
		label: 'Open with',
		items: [
			{ value: 'editor', label: 'Text editor' },
			{ value: 'viewer', label: 'Image viewer' }
		]
	},
	{ value: 'rename', label: 'Rename' },
	{ type: 'separator' },
	{ type: 'checkbox', value: 'pinned', label: 'Pinned' },
	{
		type: 'radio-group',
		label: 'Color',
		items: [
			{ value: 'red', label: 'Red' },
			{ value: 'blue', label: 'Blue' },
			{ value: 'green', label: 'Green', disabled: true }
		]
	},
	{ type: 'separator' },
	{ value: 'share', label: 'Share', disabled: true, items: [{ value: 'email', label: 'Email' }] },
	{ value: 'delete', label: 'Delete', disabled: true }
];

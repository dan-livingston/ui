import type { MenubarItem } from '#lib';

/**
 * An editor's menubar for menubar tests: a nested submenu, a separator, checkbox and radio items,
 * disabled items in a menu and on the menubar, and a menubar item with no menu.
 */
export const editorMenus: MenubarItem[] = [
	{
		value: 'file',
		label: 'File',
		items: [
			{ value: 'new', label: 'New' },
			{ value: 'open', label: 'Open' },
			{
				value: 'recent',
				label: 'Open recent',
				items: [
					{ value: 'notes', label: 'Notes.txt' },
					{ value: 'todo', label: 'Todo.txt' }
				]
			},
			{ type: 'separator' },
			{ value: 'print', label: 'Print', disabled: true },
			{ value: 'quit', label: 'Quit' }
		]
	},
	{
		value: 'edit',
		label: 'Edit',
		items: [
			{ value: 'undo', label: 'Undo' },
			{ value: 'redo', label: 'Redo' }
		]
	},
	{
		value: 'view',
		label: 'View',
		items: [
			{ type: 'checkbox', value: 'wrap', label: 'Word wrap' },
			{ type: 'checkbox', value: 'ruler', label: 'Ruler' },
			{ type: 'separator' },
			{
				type: 'radio-group',
				label: 'Zoom',
				items: [
					{ value: 'small', label: 'Small' },
					{ value: 'medium', label: 'Medium' },
					{ value: 'large', label: 'Large', disabled: true }
				]
			}
		]
	},
	{
		value: 'window',
		label: 'Window',
		disabled: true,
		items: [{ value: 'minimize', label: 'Minimize' }]
	},
	{ value: 'help', label: 'Help' }
];

<script lang="ts">
	import { Menubar, type MenubarItem } from '@dan-livingston/ui';

	const menus: MenubarItem[] = [
		{
			value: 'file',
			label: 'File',
			items: [
				{ value: 'new', label: 'New' },
				{
					value: 'recent',
					label: 'Open recent',
					items: [
						{ value: 'notes', label: 'Notes.txt' },
						{ value: 'todo', label: 'Todo.txt' }
					]
				}
			]
		}
	];
</script>

<Menubar label="Editor" items={menus} />

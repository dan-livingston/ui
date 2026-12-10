<script lang="ts">
	import { Menubar, type MenubarItem } from '@dan-livingston/ui';

	const menus: MenubarItem[] = [
		{
			value: 'file',
			label: 'File',
			items: [
				{ value: 'new', label: 'New' },
				{ value: 'open', label: 'Open' },
				{ type: 'separator' },
				{ value: 'save', label: 'Save' }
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
		{ value: 'help', label: 'Help' }
	];

	let picked = $state('nothing yet');
</script>

<Menubar label="Editor" items={menus} onselect={(value: string) => (picked = value)} />
<p>Picked: {picked}</p>

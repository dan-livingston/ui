<script lang="ts">
	import { Menubar, type MenubarItem } from '@dan-livingston/ui';

	const menus: MenubarItem[] = [
		{
			value: 'edit',
			label: 'Edit',
			items: [
				{ value: 'undo', label: 'Undo' },
				{ value: 'redo', label: 'Redo', disabled: true }
			]
		},
		{
			value: 'window',
			label: 'Window',
			disabled: true,
			items: [{ value: 'minimize', label: 'Minimize' }]
		}
	];
</script>

<Menubar label="Editor" items={menus} />

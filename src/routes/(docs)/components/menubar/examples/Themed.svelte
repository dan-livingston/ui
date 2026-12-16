<script lang="ts">
	import { Menubar, type MenubarItem } from '@dan-livingston/ui';

	const menus: MenubarItem[] = [
		{
			value: 'file',
			label: 'File',
			items: [
				{ value: 'new', label: 'New' },
				{ value: 'open', label: 'Open' }
			]
		},
		{
			value: 'edit',
			label: 'Edit',
			items: [
				{ value: 'undo', label: 'Undo' },
				{ value: 'redo', label: 'Redo' }
			]
		}
	];
</script>

<div class="brand">
	<Menubar label="Editor" items={menus} --menubar-max-block-size="8rem" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 0;
		--ui-radius-sm: 0;
	}
</style>

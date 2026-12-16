<script lang="ts">
	import { MenuButton, type MenuButtonEntry } from '@dan-livingston/ui';

	const actions: MenuButtonEntry[] = [
		{ value: 'duplicate', label: 'Duplicate' },
		{ value: 'rename', label: 'Rename' },
		{ value: 'archive', label: 'Archive' },
		{ type: 'separator' },
		{ value: 'delete', label: 'Delete' }
	];
</script>

<MenuButton items={actions}>Actions</MenuButton>

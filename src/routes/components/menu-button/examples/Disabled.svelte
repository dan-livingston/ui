<script lang="ts">
	import { MenuButton, type MenuButtonEntry } from '@dan-livingston/ui';

	const actions: MenuButtonEntry[] = [
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste', disabled: true },
		{ value: 'share', label: 'Share', disabled: true, items: [{ value: 'email', label: 'Email' }] }
	];
</script>

<div class="row">
	<MenuButton items={actions}>Edit</MenuButton>
	<MenuButton items={actions} disabled>Locked</MenuButton>
</div>

<style>
	.row {
		display: flex;
		gap: var(--ui-space-2);
	}
</style>

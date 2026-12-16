<script lang="ts">
	import { ContextMenu, type ContextMenuEntry } from '@dan-livingston/ui';

	const actions: ContextMenuEntry[] = [
		{ value: 'cut', label: 'Cut' },
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste' },
		{ type: 'separator' },
		{ value: 'select-all', label: 'Select all' }
	];
</script>

<ContextMenu label="Edit" items={actions}>
	<div class="area">Right-click here, or focus it and press Shift+F10</div>
</ContextMenu>

<style>
	.area {
		display: grid;
		place-items: center;
		min-block-size: 8rem;
		padding: var(--ui-space-4);
		border: var(--ui-border-width) dashed var(--ui-color-border);
		border-radius: var(--ui-radius-md);
	}
</style>

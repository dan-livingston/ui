<script lang="ts">
	import { ContextMenu, type ContextMenuEntry } from '@dan-livingston/ui';

	const actions: ContextMenuEntry[] = [
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste', disabled: true },
		{ value: 'share', label: 'Share', disabled: true, items: [{ value: 'email', label: 'Email' }] }
	];
</script>

<ContextMenu label="Edit" items={actions}>
	<div class="area">Nothing to paste yet</div>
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

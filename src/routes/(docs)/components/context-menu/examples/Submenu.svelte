<script lang="ts">
	import { ContextMenu, type ContextMenuEntry } from '@dan-livingston/ui';

	const actions: ContextMenuEntry[] = [
		{ value: 'open', label: 'Open' },
		{
			value: 'open-with',
			label: 'Open with',
			items: [
				{ value: 'editor', label: 'Text editor' },
				{ value: 'viewer', label: 'Image viewer' }
			]
		},
		{ value: 'rename', label: 'Rename' }
	];
</script>

<ContextMenu label="photo.jpg" items={actions}>
	<div class="area">photo.jpg</div>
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

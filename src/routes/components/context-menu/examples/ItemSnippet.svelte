<script lang="ts">
	import {
		ContextMenu,
		type ContextMenuEntry,
		type ContextMenuLabelledItem
	} from '@dan-livingston/ui';

	const actions: ContextMenuEntry[] = [
		{ value: 'cut', label: 'Cut' },
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste' }
	];

	const shortcuts: Record<string, string> = { cut: 'Ctrl+X', copy: 'Ctrl+C', paste: 'Ctrl+V' };
</script>

<ContextMenu label="Edit" items={actions}>
	<div class="area">Right-click here</div>
	{#snippet item(entry: ContextMenuLabelledItem)}
		<span class="entry">
			{entry.label}
			{#if shortcuts[entry.value]}
				<kbd>{shortcuts[entry.value]}</kbd>
			{/if}
		</span>
	{/snippet}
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

	.entry {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
	}

	kbd {
		color: var(--ui-color-fg-muted);
		font: inherit;
	}
</style>

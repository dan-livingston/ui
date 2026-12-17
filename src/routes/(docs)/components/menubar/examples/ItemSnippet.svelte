<script lang="ts">
	import { Menubar, type MenubarItem, type MenubarLabelledItem } from '@dan-livingston/ui';

	const menus: MenubarItem[] = [
		{
			value: 'edit',
			label: 'Edit',
			items: [
				{ value: 'undo', label: 'Undo' },
				{ value: 'redo', label: 'Redo' }
			]
		}
	];

	const shortcuts: Record<string, string> = { undo: 'Ctrl+Z', redo: 'Ctrl+Y' };
</script>

<Menubar label="Editor" items={menus}>
	{#snippet item(entry: MenubarLabelledItem)}
		<span class="entry">
			{entry.label}
			{#if shortcuts[entry.value]}
				<kbd>{shortcuts[entry.value]}</kbd>
			{/if}
		</span>
	{/snippet}
</Menubar>

<style>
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

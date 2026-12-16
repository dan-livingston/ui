<script lang="ts">
	import {
		MenuButton,
		type MenuButtonEntry,
		type MenuButtonLabelledItem
	} from '@dan-livingston/ui';

	const actions: MenuButtonEntry[] = [
		{ value: 'cut', label: 'Cut' },
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste' }
	];

	const shortcuts: Record<string, string> = { cut: 'Ctrl+X', copy: 'Ctrl+C', paste: 'Ctrl+V' };
</script>

<MenuButton items={actions}>
	Edit
	{#snippet item(entry: MenuButtonLabelledItem)}
		<span class="entry">
			{entry.label}
			{#if shortcuts[entry.value]}
				<kbd>{shortcuts[entry.value]}</kbd>
			{/if}
		</span>
	{/snippet}
</MenuButton>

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

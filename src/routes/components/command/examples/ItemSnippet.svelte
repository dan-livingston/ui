<script lang="ts">
	import { Command, type CommandEntry, type CommandItem } from '@dan-livingston/ui';

	const commands: CommandEntry[] = [
		{ value: 'new-file', label: 'New file' },
		{ value: 'open-file', label: 'Open file' },
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste' }
	];

	const shortcuts: Record<string, string> = {
		'new-file': 'Ctrl+N',
		'open-file': 'Ctrl+O',
		copy: 'Ctrl+C',
		paste: 'Ctrl+V'
	};
</script>

<Command label="Command" items={commands}>
	{#snippet item(command: CommandItem)}
		<span class="item">
			{command.label}
			<kbd>{shortcuts[command.value]}</kbd>
		</span>
	{/snippet}
</Command>

<style>
	.item {
		display: flex;
		justify-content: space-between;
		gap: var(--ui-space-4);
	}

	kbd {
		color: var(--ui-color-fg-muted);
		font: inherit;
	}
</style>

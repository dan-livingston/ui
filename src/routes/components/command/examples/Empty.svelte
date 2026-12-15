<script lang="ts">
	import { Command, type CommandEntry } from '@dan-livingston/ui';

	const commands: CommandEntry[] = [
		{ value: 'new-file', label: 'New file' },
		{ value: 'open-file', label: 'Open file' },
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste' }
	];
</script>

<Command label="Command" items={commands} query="print">
	{#snippet empty(query: string)}
		No command matches “{query}”.
	{/snippet}
</Command>

<script lang="ts">
	import { Command, type CommandEntry } from '@dan-livingston/ui';

	const commands: CommandEntry[] = [
		{ value: 'undo', label: 'Undo' },
		{ value: 'redo', label: 'Redo', disabled: true },
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste', disabled: true }
	];
</script>

<Command label="Command" items={commands} />

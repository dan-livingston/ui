<script lang="ts">
	import { Command, type CommandEntry, type CommandItem } from '@dan-livingston/ui';

	const commands: CommandEntry[] = [
		{ value: 'new-file', label: 'New file' },
		{ value: 'open-file', label: 'Open file' },
		{
			type: 'group',
			label: 'Edit',
			items: [
				{ value: 'undo', label: 'Undo' },
				{ value: 'copy', label: 'Copy' },
				{ value: 'paste', label: 'Paste' }
			]
		},
		{
			type: 'group',
			label: 'View',
			items: [
				{ value: 'zoom-in', label: 'Zoom in' },
				{ value: 'zoom-out', label: 'Zoom out' }
			]
		}
	];

	let ran = $state('nothing yet');
</script>

<Command label="Command" items={commands} onselect={(item: CommandItem) => (ran = item.label)} />
<p>Ran: {ran}</p>

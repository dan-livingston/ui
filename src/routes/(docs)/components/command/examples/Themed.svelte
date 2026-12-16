<script lang="ts">
	import { Command, type CommandEntry } from '@dan-livingston/ui';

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
</script>

<div class="brand">
	<Command label="Command" items={commands} --command-max-block-size="10rem" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
		--ui-radius-sm: 8px;
	}
</style>

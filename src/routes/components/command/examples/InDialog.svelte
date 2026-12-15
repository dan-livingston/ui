<script lang="ts">
	import { Button, Command, Dialog, type CommandEntry } from '@dan-livingston/ui';

	const commands: CommandEntry[] = [
		{ value: 'new-file', label: 'New file' },
		{ value: 'open-file', label: 'Open file' },
		{ value: 'copy', label: 'Copy' },
		{ value: 'paste', label: 'Paste' }
	];

	let open = $state(false);
	let query = $state('');
</script>

<Button onclick={() => (open = true)}>Open command palette</Button>
<Dialog bind:open onopenchange={() => (query = '')}>
	{#snippet heading()}
		Commands
	{/snippet}
	<Command
		label="Search commands"
		items={commands}
		bind:query
		onselect={() => (open = false)}
		style="display: grid"
	/>
</Dialog>

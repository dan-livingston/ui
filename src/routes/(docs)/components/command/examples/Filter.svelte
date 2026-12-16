<script lang="ts">
	import { Command, type CommandEntry, type CommandFilter } from '@dan-livingston/ui';

	const commands: CommandEntry[] = [
		{ value: 'new-file', label: 'New file' },
		{ value: 'open-file', label: 'Open file' },
		{ value: 'save-file', label: 'Save file' },
		{ value: 'save-all', label: 'Save all' }
	];

	const initials: CommandFilter = (item, query) => {
		const letters = item.label
			.split(' ')
			.map((word) => word[0])
			.join('')
			.toLocaleLowerCase();
		return letters.startsWith(query.trim().toLocaleLowerCase());
	};
</script>

<Command label="Command" items={commands} filter={initials} query="sa" />

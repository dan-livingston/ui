<script lang="ts">
	import { Command, type CommandEntry } from '@dan-livingston/ui';

	const commands: CommandEntry[] = [
		{ value: 'new-file', label: 'New file', keywords: ['create', 'add'] },
		{ value: 'open-file', label: 'Open file', keywords: ['browse', 'load'] },
		{ value: 'settings', label: 'Settings', keywords: ['preferences', 'options'] },
		{ value: 'sign-out', label: 'Sign out', keywords: ['log out', 'leave'] }
	];
</script>

<Command label="Command" items={commands} query="pref" />

<script lang="ts">
	import { Button, ContextMenu, type ContextMenuEntry } from '@dan-livingston/ui';

	const files = ['notes.txt', 'photo.jpg', 'report.pdf'];
	const actions: ContextMenuEntry[] = [
		{ value: 'open', label: 'Open' },
		{ value: 'rename', label: 'Rename' },
		{ value: 'delete', label: 'Delete' }
	];

	let file = $state(files[0]);
	let last = $state('');
</script>

<ContextMenu
	label="Actions for {file}"
	items={actions}
	tabindex={-1}
	onselect={(action) => (last = `${action} ${file}`)}
>
	<ul>
		{#each files as name (name)}
			<li>
				<Button oncontextmenu={() => (file = name)} onfocus={() => (file = name)}>{name}</Button>
			</li>
		{/each}
	</ul>
</ContextMenu>
<p>Last action: {last || 'none'}</p>

<style>
	ul {
		display: grid;
		gap: var(--ui-space-1);
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>

<!--
	Command palettes whose snippets are switched on by plain flags, so a server render driven from
	the browser, where props must be serializable, can still cover the snippet states, and
	`withFilter` passes `startsWith`. `copies` renders several side by side, to check their IDs
	differ. `inDialog` puts one in an open Dialog titled "Commands", to check which Escape reaches it.
-->
<script lang="ts">
	import { Command, Dialog, type CommandItem, type CommandProps } from '#lib';
	import { startsWith } from './commands.js';

	let {
		withItem = false,
		withEmpty = false,
		withFilter = false,
		copies = 1,
		inDialog = false,
		...props
	}: Omit<CommandProps, 'item' | 'empty' | 'filter'> & {
		withItem?: boolean;
		withEmpty?: boolean;
		withFilter?: boolean;
		copies?: number;
		inDialog?: boolean;
	} = $props();
</script>

{#snippet item(command: CommandItem)}
	<strong>{command.label}</strong>
{/snippet}

{#snippet empty(query: string)}
	No command for {query}
{/snippet}

{#snippet heading()}
	Commands
{/snippet}

{#if inDialog}
	<Dialog open {heading}>
		<Command {...props} />
	</Dialog>
{:else}
	{#each { length: copies }, copy (copy)}
		<Command
			{...props}
			item={withItem ? item : undefined}
			empty={withEmpty ? empty : undefined}
			filter={withFilter ? startsWith : undefined}
		/>
	{/each}
{/if}

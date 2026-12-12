<!--
	A window splitter between two panes of text, its snippets fixed so a server render driven from
	the browser, where props must be serializable, can render it. `copies` renders several, to check
	their IDs differ.
-->
<script lang="ts">
	import { WindowSplitter, type WindowSplitterProps } from '#lib';

	let {
		label = 'Folders',
		copies = 1,
		...props
	}: Omit<WindowSplitterProps, 'label' | 'primary' | 'secondary' | 'ref'> & {
		label?: string;
		copies?: number;
	} = $props();
</script>

{#snippet folders()}
	<p>Inbox</p>
{/snippet}

{#snippet message()}
	<p>Lunch on Friday?</p>
{/snippet}

{#each { length: copies }, copy (copy)}
	<WindowSplitter {label} {...props} primary={folders} secondary={message} />
{/each}

<!--
	Dialogs whose heading and content are plain text, with a button in the content, so a server
	render driven from the browser, where props must be serializable, can still give them snippets.
	`copies` renders several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Dialog, type DialogProps } from '#lib';

	let {
		headingText = 'Delete file',
		contentText = 'The file is gone for good.',
		copies = 1,
		...props
	}: Omit<DialogProps, 'heading' | 'children'> & {
		headingText?: string;
		contentText?: string;
		copies?: number;
	} = $props();
</script>

{#snippet heading()}
	{headingText}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Dialog {...props} {heading}>
		<p>{contentText}</p>
		<button type="button">Delete</button>
	</Dialog>
{/each}

<!--
	Drawers whose heading and content are plain text, with a button in the content, so a server
	render driven from the browser, where props must be serializable, can still give them snippets.
	`copies` renders several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Drawer, type DrawerProps } from '#lib';

	let {
		headingText = 'Filters',
		contentText = 'Show only unread messages.',
		copies = 1,
		...props
	}: Omit<DrawerProps, 'heading' | 'children'> & {
		headingText?: string;
		contentText?: string;
		copies?: number;
	} = $props();
</script>

{#snippet heading()}
	{headingText}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Drawer {...props} {heading}>
		<p>{contentText}</p>
		<button type="button">Apply</button>
	</Drawer>
{/each}

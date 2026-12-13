<!--
	Sidebars whose toggle is plain text and whose content is two links, so a server render driven
	from the browser, where props must be serializable, can still give them snippets. `copies`
	renders several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Sidebar, type SidebarProps } from '#lib';

	let {
		toggleText = 'Menu',
		copies = 1,
		...props
	}: Omit<SidebarProps, 'toggle' | 'children'> & {
		toggleText?: string;
		copies?: number;
	} = $props();
</script>

{#snippet toggle()}
	{toggleText}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Sidebar {...props} {toggle}>
		<a href="#inbox">Inbox</a>
		<a href="#archive">Archive</a>
	</Sidebar>
{/each}

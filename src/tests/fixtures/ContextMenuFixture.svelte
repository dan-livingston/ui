<!--
	A context menu over the file actions, with an area to open it over, whose item snippet and a
	focusable button inside the area are switched on with plain flags, so a server render driven from
	the browser, where props must be serializable, can still give them. `copies` renders several.
-->
<script lang="ts">
	import { ContextMenu, type ContextMenuEntry, type ContextMenuProps } from '#lib';
	import { fileActions } from './file-actions.js';
	import { strongLabel } from './labelled-snippets.js';

	let {
		items = fileActions,
		boldItems = false,
		withButton = false,
		copies = 1,
		checked = $bindable(),
		...props
	}: Omit<ContextMenuProps, 'items' | 'item' | 'children'> & {
		items?: ContextMenuEntry[];
		boldItems?: boolean;
		withButton?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<ContextMenu
		{items}
		item={boldItems ? strongLabel : undefined}
		bind:checked
		style="block-size: 8rem"
		{...props}
	>
		<p>photo.jpg</p>
		{#if withButton}
			<button type="button">Details</button>
		{/if}
	</ContextMenu>
{/each}

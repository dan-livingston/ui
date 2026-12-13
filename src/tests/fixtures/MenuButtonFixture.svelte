<!--
	A menu button over the file actions, labelled "Actions", whose item snippet and an icon in place
	of its label are switched on with plain flags, so a server render driven from the browser, where
	props must be serializable, can still give them. `copies` renders several.
-->
<script lang="ts">
	import { MenuButton, type MenuButtonEntry, type MenuButtonProps } from '#lib';
	import { fileActions } from './file-actions.js';
	import { strongLabel } from './labelled-snippets.js';

	let {
		items = fileActions,
		boldItems = false,
		iconOnly = false,
		copies = 1,
		checked = $bindable(),
		...props
	}: Omit<MenuButtonProps, 'items' | 'item' | 'children'> & {
		items?: MenuButtonEntry[];
		boldItems?: boolean;
		iconOnly?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<MenuButton {items} item={boldItems ? strongLabel : undefined} bind:checked {...props}>
		{#if iconOnly}
			<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
				<circle cx="8" cy="3" r="1.5" />
				<circle cx="8" cy="8" r="1.5" />
				<circle cx="8" cy="13" r="1.5" />
			</svg>
		{:else}
			Actions
		{/if}
	</MenuButton>
{/each}

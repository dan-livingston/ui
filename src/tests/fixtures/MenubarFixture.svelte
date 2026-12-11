<!--
	Menubars over the editor menus whose item snippet is switched on with a plain flag, so a server
	render driven from the browser, where props must be serializable, can still give it one.
	`copies` renders several side by side.
-->
<script lang="ts">
	import { Menubar, type MenubarItem, type MenubarProps } from '#lib';
	import { editorMenus } from './editor-menus.js';
	import { strongLabel } from './labelled-snippets.js';

	let {
		items = editorMenus,
		boldItems = false,
		copies = 1,
		...props
	}: Omit<MenubarProps, 'items' | 'item'> & {
		items?: MenubarItem[];
		boldItems?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Menubar {items} item={boldItems ? strongLabel : undefined} {...props} />
{/each}

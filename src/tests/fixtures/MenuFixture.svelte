<!--
	The shared menu over the file actions with a menu tree of its own, so it renders and hydrates
	apart from the components that open it. Its props are plain, so a server render driven from the
	browser, where props must be serializable, can still give them.
-->
<script lang="ts">
	import Menu from '#lib/menu/Menu.svelte';
	import { menuIds } from '#lib/menu/menu.js';
	import { createMenuTree } from '#lib/menu/menu-tree.svelte.js';
	import { createPopup } from '#lib/popup/create-popup.js';
	import { fileActions } from './file-actions.js';
	import { strongLabel } from './labelled-snippets.js';

	let {
		id = 'files',
		checked = [],
		open = false,
		boldItems = false
	}: { id?: string; checked?: string[]; open?: boolean; boldItems?: boolean } = $props();

	let ids = $derived(menuIds(id));
	let root: HTMLDivElement | undefined = $state();

	const tree = createMenuTree({
		root: () => root,
		directed: () => root,
		itemId: (key) => ids.itemId(key),
		menuId: (key) => ids.menuId(key),
		checked: () => checked,
		commitChecked: () => {},
		select: () => {},
		closeAll: () => {},
		isTop: (parent) => parent === '',
		closeTop: () => {},
		arrowOut: () => {}
	});
</script>

<div bind:this={root} style:--menu-max-block-size="20rem">
	<span {...createPopup(ids.menuId('')).anchor}>Files</span>
	<Menu
		{tree}
		{ids}
		key=""
		entries={fileActions}
		{checked}
		{open}
		placement={{ side: 'bottom' }}
		item={boldItems ? strongLabel : undefined}
		aria-label="File actions"
	/>
</div>

<!--
	Navigation menus whose item snippet is switched on with a plain flag, so a server render driven
	from the browser, where props must be serializable, can still give them one. `copies` renders
	several side by side.
-->
<script lang="ts">
	import { NavigationMenu, type NavigationMenuItem, type NavigationMenuProps } from '#lib';
	import { strongLabel } from './labelled-snippets.js';
	import { siteSections } from './site-sections.js';

	let {
		items = siteSections,
		label = 'Main',
		boldItems = false,
		copies = 1,
		...props
	}: Omit<NavigationMenuProps, 'items' | 'label' | 'item'> & {
		items?: NavigationMenuItem[];
		label?: string;
		boldItems?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<NavigationMenu {items} {label} item={boldItems ? strongLabel : undefined} {...props} />
{/each}

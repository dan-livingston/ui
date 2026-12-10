<!--
	Breadcrumbs whose snippets are switched on with plain flags, so a server render driven from the
	browser, where props must be serializable, can still give them snippets. `copies` renders
	several side by side.
-->
<script lang="ts">
	import { Breadcrumb, type BreadcrumbItem, type BreadcrumbProps } from '#lib';
	import { strongLabel } from './labelled-snippets.js';
	import { textSnippet } from './text-snippet.js';
	import { trail } from './trail.js';

	let {
		items = trail,
		label = 'Breadcrumb',
		boldItems = false,
		dotSeparator = false,
		copies = 1,
		...props
	}: Omit<BreadcrumbProps, 'items' | 'label' | 'item' | 'separator'> & {
		items?: BreadcrumbItem[];
		label?: string;
		boldItems?: boolean;
		dotSeparator?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Breadcrumb
		{items}
		{label}
		item={boldItems ? strongLabel : undefined}
		separator={dotSeparator ? textSnippet('•') : undefined}
		{...props}
	/>
{/each}

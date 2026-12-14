<!--
	A tree view whose node snippet is plain markup, switched on by a flag, so a server render driven
	from the browser, where props must be serializable, can still cover it. `copies` renders several
	side by side, to check their IDs differ.
-->
<script lang="ts">
	import { TreeView, type TreeViewNode, type TreeViewProps } from '#lib';

	let {
		withNode = false,
		copies = 1,
		...props
	}: Omit<TreeViewProps, 'node'> & { withNode?: boolean; copies?: number } = $props();
</script>

{#snippet node(item: TreeViewNode)}
	<strong>{item.label}</strong>
{/snippet}

{#each { length: copies }, copy (copy)}
	<TreeView {...props} node={withNode ? node : undefined} />
{/each}

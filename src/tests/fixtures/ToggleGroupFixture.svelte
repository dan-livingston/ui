<!--
	A toggle group whose item snippet is switched on by a flag, so a server render driven from the
	browser, where props must be serializable, can still cover it. `copies` renders several side by
	side.
-->
<script lang="ts">
	import { ToggleGroup, type ToggleGroupProps } from '#lib';
	import { strongLabel } from './labelled-snippets.js';

	let {
		withItem = false,
		copies = 1,
		...props
	}: Omit<ToggleGroupProps, 'item'> & { withItem?: boolean; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<ToggleGroup {...props} item={withItem ? strongLabel : undefined} />
{/each}

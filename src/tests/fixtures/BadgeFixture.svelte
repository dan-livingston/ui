<!--
	Badges holding `label` as plain text, so a server render driven from the browser, where props
	must be serializable, can still give them content. `copies` renders several in a line of text.
-->
<script lang="ts">
	import { Badge, type BadgeProps } from '#lib';

	let {
		label = 'In progress',
		copies = 1,
		...props
	}: Omit<BadgeProps, 'children' | 'ref'> & { label?: string; copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<p>Status: <Badge {...props}>{label}</Badge></p>
{/each}

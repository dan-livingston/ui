<!--
	An accordion whose snippets are plain text, switched on by flags, so a server render driven from
	the browser, where props must be serializable, can still cover them. Each panel reads
	"<label> panel". `copies` renders several side by side, to check their IDs differ.
-->
<script lang="ts">
	import { Accordion, type AccordionItem, type AccordionProps } from '#lib';

	let {
		withHeader = false,
		copies = 1,
		...props
	}: Omit<AccordionProps, 'header' | 'panel'> & {
		withHeader?: boolean;
		copies?: number;
	} = $props();
</script>

{#snippet header(item: AccordionItem)}
	<strong>{item.label}</strong>
{/snippet}

{#snippet panel(item: AccordionItem)}
	{item.label} panel
{/snippet}

{#each { length: copies }, copy (copy)}
	<Accordion {...props} header={withHeader ? header : undefined} {panel} />
{/each}

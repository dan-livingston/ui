<!--
	Disclosures whose summary and content are plain text, so a server render driven from the browser,
	where props must be serializable, can still give them snippets. `copies` renders several side by
	side, to check their IDs differ.
-->
<script lang="ts">
	import { Disclosure, type DisclosureProps } from '#lib';

	let {
		summaryText = 'Shipping',
		contentText = 'Ships within two days.',
		copies = 1,
		...props
	}: Omit<DisclosureProps, 'summary' | 'children'> & {
		summaryText?: string;
		contentText?: string;
		copies?: number;
	} = $props();
</script>

{#snippet summary()}
	{summaryText}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Disclosure {...props} {summary}>{contentText}</Disclosure>
{/each}

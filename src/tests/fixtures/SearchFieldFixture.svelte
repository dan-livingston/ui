<!--
	Search fields rendered one after another, `copies` of them, so a server render can show two
	instances. `inPopover` puts one inside a Popover opened by a button named "Filter", to check
	which Escape reaches it.
-->
<script lang="ts">
	import { Popover, SearchField, type SearchFieldProps } from '#lib';

	let {
		label = 'Search',
		copies = 1,
		inPopover = false,
		...props
	}: Omit<SearchFieldProps, 'label'> & {
		label?: string;
		copies?: number;
		inPopover?: boolean;
	} = $props();
</script>

{#snippet trigger()}
	Filter
{/snippet}

{#if inPopover}
	<Popover {trigger}>
		<SearchField {label} {...props} />
	</Popover>
{:else}
	{#each { length: copies }, copy (copy)}
		<SearchField {label} {...props} />
	{/each}
{/if}

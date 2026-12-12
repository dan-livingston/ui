<!--
	Paginations with their required labels filled in, whose callbacks are switched on with plain
	flags, so a server render driven from the browser, where props must be serializable, can still
	give them. `links` links each page to `#page-<n>`; `copies` renders several side by side.
-->
<script lang="ts">
	import { Pagination, type PaginationProps } from '#lib';

	let {
		count = 20,
		label = 'Pagination',
		pageLabels = false,
		links = false,
		copies = 1,
		...props
	}: Omit<
		PaginationProps,
		'count' | 'label' | 'previousLabel' | 'nextLabel' | 'pageLabel' | 'href'
	> & {
		count?: number;
		label?: string;
		pageLabels?: boolean;
		links?: boolean;
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Pagination
		{count}
		{label}
		previousLabel="Previous"
		nextLabel="Next"
		pageLabel={pageLabels ? (page) => `Page ${page}` : undefined}
		href={links ? (page) => `#page-${page}` : undefined}
		{...props}
	/>
{/each}

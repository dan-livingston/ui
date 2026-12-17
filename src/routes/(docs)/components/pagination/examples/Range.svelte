<script lang="ts">
	import { Pagination } from '@dan-livingston/ui';

	let page = $state(50);
</script>

<Pagination
	bind:page
	count={100}
	siblingCount={2}
	boundaryCount={2}
	label="Pagination with more pages shown"
	previousLabel="Previous"
	nextLabel="Next"
	pageLabel={(number) => `Page ${number}`}
/>

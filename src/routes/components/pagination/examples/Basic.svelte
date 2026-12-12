<script lang="ts">
	import { Pagination } from '@dan-livingston/ui';

	let page = $state(1);
</script>

<Pagination
	bind:page
	count={10}
	label="Pagination"
	previousLabel="Previous"
	nextLabel="Next"
	pageLabel={(number) => `Page ${number}`}
/>

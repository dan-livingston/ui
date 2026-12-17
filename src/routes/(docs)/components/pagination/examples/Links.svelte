<script lang="ts">
	import { Pagination } from '@dan-livingston/ui';

	// In an app, read the page from the URL, such as SvelteKit's page.url.searchParams.
	const page = 4;
	const href = (number: number) => `https://example.com/results?page=${number}`;
</script>

<Pagination
	{page}
	{href}
	count={10}
	label="Search results pages"
	previousLabel="Previous"
	nextLabel="Next"
	pageLabel={(number) => `Page ${number}`}
/>

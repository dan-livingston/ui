<script lang="ts">
	import { Pagination } from '@dan-livingston/ui';

	let page = $state(5);
</script>

<div class="brand">
	<Pagination
		bind:page
		count={10}
		label="Themed pagination"
		previousLabel="Previous"
		nextLabel="Next"
		pageLabel={(number) => `Page ${number}`}
	/>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 999px;
	}
</style>

<script lang="ts">
	import { SearchField } from '@dan-livingston/ui';
</script>

<div class="brand">
	<SearchField label="Search teas" clearLabel="Clear search" value="Sencha" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(55% 0.05 165), oklch(60% 0.06 165));
		--ui-radius-md: 0;
	}
</style>

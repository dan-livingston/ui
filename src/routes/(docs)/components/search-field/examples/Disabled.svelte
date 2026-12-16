<script lang="ts">
	import { SearchField } from '@dan-livingston/ui';
</script>

<div class="fields">
	<SearchField label="Search teas" value="Sencha" clearLabel="Clear search" disabled />
	<SearchField label="Saved search" value="Oolong" clearLabel="Clear search" readonly />
</div>

<style>
	.fields {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

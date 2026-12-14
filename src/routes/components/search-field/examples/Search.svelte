<script lang="ts">
	import { SearchField } from '@dan-livingston/ui';

	let searched = $state('');
</script>

<search>
	<SearchField
		label="Search the shop"
		clearLabel="Clear search"
		onsearch={(query: string) => (searched = query)}
	/>
</search>
<p>Searched for: {searched || 'nothing yet'}</p>

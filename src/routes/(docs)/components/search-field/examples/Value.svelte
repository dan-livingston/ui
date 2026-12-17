<script lang="ts">
	import { SearchField } from '@dan-livingston/ui';

	const teas = ['Assam', 'Darjeeling', 'Earl Grey', 'Genmaicha', 'Oolong', 'Sencha'];
	let query = $state('');
	let matches = $derived(teas.filter((tea) => tea.toLowerCase().includes(query.toLowerCase())));
</script>

<SearchField label="Filter teas" clearLabel="Clear filter" bind:value={query} />
<ul>
	{#each matches as tea (tea)}
		<li>{tea}</li>
	{/each}
</ul>

<!-- A checkbox over a group of options, mixed while only some are checked, as in the APG's mixed example. -->
<script lang="ts">
	import { Checkbox } from '#lib';

	const condiments = ['Lettuce', 'Tomato', 'Mustard'];
	let chosen: Record<string, boolean> = $state({ Lettuce: true, Tomato: false, Mustard: false });

	let count = $derived(condiments.filter((condiment) => chosen[condiment]).length);
</script>

<Checkbox
	label="All condiments"
	checked={count === condiments.length}
	indeterminate={count > 0 && count < condiments.length}
	onchange={(checked: boolean) => {
		for (const condiment of condiments) chosen[condiment] = checked;
	}}
/>
{#each condiments as condiment (condiment)}
	<Checkbox label={condiment} bind:checked={chosen[condiment]} />
{/each}

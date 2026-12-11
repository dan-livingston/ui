<script lang="ts">
	import { Checkbox } from '@dan-livingston/ui';

	const condiments = ['Lettuce', 'Tomato', 'Mustard'];
	let chosen: Record<string, boolean> = $state({ Lettuce: true, Tomato: false, Mustard: false });

	let count = $derived(condiments.filter((condiment) => chosen[condiment]).length);
</script>

<fieldset>
	<legend>Sandwich condiments</legend>
	<Checkbox
		label="All condiments"
		checked={count === condiments.length}
		indeterminate={count > 0 && count < condiments.length}
		onchange={(checked: boolean) => {
			for (const condiment of condiments) chosen[condiment] = checked;
		}}
	/>
	<div class="options">
		{#each condiments as condiment (condiment)}
			<Checkbox label={condiment} bind:checked={chosen[condiment]} />
		{/each}
	</div>
</fieldset>

<style>
	fieldset {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-2);
		margin: 0;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
	}

	.options {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-2);
		padding-inline-start: var(--ui-space-8);
	}
</style>

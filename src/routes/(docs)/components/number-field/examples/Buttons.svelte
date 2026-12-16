<script lang="ts">
	import { NumberField } from '@dan-livingston/ui';
</script>

<div class="fields">
	<NumberField
		label="Copies"
		value={1}
		min={1}
		max={99}
		decrementLabel="Fewer copies"
		incrementLabel="More copies"
	/>
	<NumberField label="Year" value={1984} min={1900} max={2100} />
</div>

<style>
	.fields {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

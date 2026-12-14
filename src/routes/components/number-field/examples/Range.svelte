<script lang="ts">
	import { NumberField } from '@dan-livingston/ui';
</script>

<div class="fields">
	<NumberField
		label="Weight (kg)"
		value={12.5}
		min={0}
		max={50}
		step={0.5}
		decrementLabel="Lighter"
		incrementLabel="Heavier"
	/>
	<NumberField label="Temperature (°C)" value={-4} step={0.1} pageStep={5} />
</div>

<style>
	.fields {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

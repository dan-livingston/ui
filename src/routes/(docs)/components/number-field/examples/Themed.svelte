<script lang="ts">
	import { NumberField } from '@dan-livingston/ui';
</script>

<div class="brand">
	<NumberField
		label="Tickets"
		value={2}
		min={1}
		max={9}
		decrementLabel="Fewer"
		incrementLabel="More"
	/>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(55% 0.05 165), oklch(60% 0.06 165));
		--ui-radius-md: 0;
	}
</style>

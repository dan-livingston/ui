<script lang="ts">
	import { RangeCalendar } from '@dan-livingston/ui';
</script>

<div class="brand">
	<RangeCalendar
		label="Stay"
		startLabel="Check-in"
		endLabel="Check-out"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		value={{ start: '2026-03-12', end: '2026-03-15' }}
	/>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
		--ui-radius-sm: 8px;
	}
</style>

<script lang="ts">
	import { DateRangePicker } from '@dan-livingston/ui';
</script>

<div class="brand">
	<DateRangePicker
		label="Stay"
		startLabel="Check-in"
		endLabel="Check-out"
		buttonLabel="Choose dates"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		description="Month, day and year, as MM/DD/YYYY."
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

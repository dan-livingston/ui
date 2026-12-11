<script lang="ts">
	import { DatePicker } from '@dan-livingston/ui';
</script>

<div class="brand">
	<DatePicker
		label="Due date"
		buttonLabel="Choose date"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		description="Month, day and year, as MM/DD/YYYY."
		value="2026-03-12"
	/>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
		--ui-radius-sm: 8px;
	}
</style>

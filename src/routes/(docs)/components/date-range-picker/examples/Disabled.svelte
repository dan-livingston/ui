<script lang="ts">
	import { DateRangePicker } from '@dan-livingston/ui';
</script>

<DateRangePicker
	label="Stay"
	startLabel="Check-in"
	endLabel="Check-out"
	buttonLabel="Choose dates"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	description="Month, day and year, as MM/DD/YYYY."
	value={{ start: '2026-03-12', end: '2026-03-15' }}
	disabled
/>

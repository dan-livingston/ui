<script lang="ts">
	import { DateRangePicker, type DateRange } from '@dan-livingston/ui';

	let value: DateRange | undefined = $state({ start: '2026-03-12', end: '2026-03-15' });
</script>

<DateRangePicker
	label="Stay"
	startLabel="Check-in"
	endLabel="Check-out"
	buttonLabel="Choose dates"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	description="Month, day and year, as MM/DD/YYYY."
	bind:value
/>
<p>Value: {value?.start ?? 'none'} to {value?.end ?? 'none'}</p>

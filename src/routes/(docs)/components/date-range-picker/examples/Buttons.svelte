<script lang="ts">
	import { DateRangePicker } from '@dan-livingston/ui';
</script>

<DateRangePicker
	label="Lease"
	startLabel="Starts"
	endLabel="Ends"
	buttonLabel="Choose dates"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	description="Month, day and year, as MM/DD/YYYY."
	previousYearLabel="Previous year"
	nextYearLabel="Next year"
	closeLabel="Cancel"
	endPrompt="Now choose the last day of the lease"
	changeButtonLabel={(start, end) => `Change dates, ${start} to ${end}`}
	value={{ start: '2026-09-01', end: '2027-08-31' }}
/>

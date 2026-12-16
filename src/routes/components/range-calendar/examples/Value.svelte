<script lang="ts">
	import { RangeCalendar, type DateRange } from '@dan-livingston/ui';

	let value: DateRange | undefined = $state({ start: '2026-03-12', end: '2026-03-15' });
</script>

<RangeCalendar
	label="Stay"
	startLabel="Check-in"
	endLabel="Check-out"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	endPrompt="Now choose the check-out date"
	bind:value
/>
<p>Selected: {value?.start ?? 'nothing'} to {value?.end ?? 'nothing'}</p>

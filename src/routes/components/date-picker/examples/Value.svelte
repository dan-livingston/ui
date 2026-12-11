<script lang="ts">
	import { DatePicker } from '@dan-livingston/ui';

	let value: string | undefined = $state('2026-03-12');
</script>

<DatePicker
	label="Due date"
	buttonLabel="Choose date"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	description="Month, day and year, as MM/DD/YYYY."
	bind:value
/>
<p>Value: {value ?? 'none'}</p>

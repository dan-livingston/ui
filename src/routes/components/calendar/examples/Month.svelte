<script lang="ts">
	import { Calendar } from '@dan-livingston/ui';

	let month = $state('2026-06');
</script>

<Calendar
	label="Holiday starts"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	bind:month
/>
<p>Showing {month}</p>

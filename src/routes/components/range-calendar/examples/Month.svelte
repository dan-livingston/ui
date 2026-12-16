<script lang="ts">
	import { RangeCalendar } from '@dan-livingston/ui';

	let month = $state('2026-06');
</script>

<RangeCalendar
	label="Holiday"
	startLabel="First day"
	endLabel="Last day"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	bind:month
/>
<p>Showing {month}</p>

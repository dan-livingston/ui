<!--
	Calendars with their required labels filled in. `copies` renders several side by side, to check
	their IDs differ.
-->
<script lang="ts">
	import { Calendar, type CalendarProps } from '#lib';

	let {
		copies = 1,
		...props
	}: Omit<CalendarProps, 'previousMonthLabel' | 'nextMonthLabel'> & { copies?: number } = $props();
</script>

{#each { length: copies }, copy (copy)}
	<Calendar previousMonthLabel="Previous month" nextMonthLabel="Next month" {...props} />
{/each}

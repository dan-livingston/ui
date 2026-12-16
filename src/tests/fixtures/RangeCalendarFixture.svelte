<!--
	Range calendars with their required labels filled in. `copies` renders several side by side, to
	check their IDs differ.
-->
<script lang="ts">
	import { RangeCalendar, type RangeCalendarProps } from '#lib';

	let {
		copies = 1,
		...props
	}: Omit<RangeCalendarProps, 'previousMonthLabel' | 'nextMonthLabel'> & { copies?: number } =
		$props();
</script>

{#each { length: copies }, copy (copy)}
	<RangeCalendar previousMonthLabel="Previous month" nextMonthLabel="Next month" {...props} />
{/each}

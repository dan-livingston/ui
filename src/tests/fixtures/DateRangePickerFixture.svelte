<!--
	Date range pickers with their required labels filled in. `copies` renders several side by side,
	to check their IDs differ, and `withChangeLabel` names the button after the selected range.
-->
<script lang="ts">
	import { DateRangePicker, type DateRangePickerProps } from '#lib';

	let {
		copies = 1,
		withChangeLabel = false,
		...props
	}: Omit<
		DateRangePickerProps,
		| 'startLabel'
		| 'endLabel'
		| 'buttonLabel'
		| 'changeButtonLabel'
		| 'previousMonthLabel'
		| 'nextMonthLabel'
	> & {
		copies?: number;
		withChangeLabel?: boolean;
	} = $props();

	const changeLabel = (start: string, end: string) => `Change dates, ${start} to ${end}`;
</script>

{#each { length: copies }, copy (copy)}
	<DateRangePicker
		startLabel="Check-in"
		endLabel="Check-out"
		buttonLabel="Choose dates"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		changeButtonLabel={withChangeLabel ? changeLabel : undefined}
		{...props}
	/>
{/each}

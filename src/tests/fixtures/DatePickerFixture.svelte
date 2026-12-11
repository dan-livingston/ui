<!--
	Date pickers with their required labels filled in. `copies` renders several side by side, to
	check their IDs differ, and `withChangeLabel` names the button after the selected date.
-->
<script lang="ts">
	import { DatePicker, type DatePickerProps } from '#lib';

	let {
		copies = 1,
		withChangeLabel = false,
		...props
	}: Omit<
		DatePickerProps,
		'buttonLabel' | 'changeButtonLabel' | 'previousMonthLabel' | 'nextMonthLabel'
	> & {
		copies?: number;
		withChangeLabel?: boolean;
	} = $props();

	const changeLabel = (date: string) => `Change date, ${date}`;
</script>

{#each { length: copies }, copy (copy)}
	<DatePicker
		buttonLabel="Choose date"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		changeButtonLabel={withChangeLabel ? changeLabel : undefined}
		{...props}
	/>
{/each}

<!--
	Date pickers with their required labels filled in. `copies` renders several side by side, to
	check their IDs differ.
-->
<script lang="ts">
	import { DatePicker, type DatePickerProps } from '#lib';

	let {
		copies = 1,
		...props
	}: Omit<DatePickerProps, 'buttonLabel' | 'previousMonthLabel' | 'nextMonthLabel'> & {
		copies?: number;
	} = $props();
</script>

{#each { length: copies }, copy (copy)}
	<DatePicker
		buttonLabel="Choose date"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		{...props}
	/>
{/each}

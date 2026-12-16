<script lang="ts">
	import { DatePicker } from '@dan-livingston/ui';
</script>

<DatePicker
	label="Date of birth"
	buttonLabel="Choose date"
	previousMonthLabel="Previous month"
	nextMonthLabel="Next month"
	description="Month, day and year, as MM/DD/YYYY."
	previousYearLabel="Previous year"
	nextYearLabel="Next year"
	closeLabel="Cancel"
	changeButtonLabel={(date) => `Change date, ${date}`}
	value="1990-06-15"
/>

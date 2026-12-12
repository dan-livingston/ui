<script lang="ts">
	import { Button, DatePicker } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const date = new FormData(event.currentTarget).get('check-in') as string;
		const weekday = new Date(`${date}T00:00Z`).getUTCDay();
		error = weekday === 0 || weekday === 6 ? 'We’re closed at weekends' : undefined;
		submitted = error ? '' : date;
	}}
>
	<DatePicker
		label="Check-in (required)"
		buttonLabel="Choose date"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		name="check-in"
		min="2026-03-02"
		required
		description="Monday to Friday, as MM/DD/YYYY."
		{error}
	/>
	<Button type="submit">Book</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Booked: {submitted || 'nothing yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

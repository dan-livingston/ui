<script lang="ts">
	import { Button, DateRangePicker } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();

	const nights = (start: string, end: string) =>
		(Date.parse(`${end}T00:00Z`) - Date.parse(`${start}T00:00Z`)) / 86_400_000;
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const start = data.get('check-in') as string;
		const end = data.get('check-out') as string;
		error = nights(start, end) < 1 ? 'Stay at least one night' : undefined;
		submitted = error ? '' : `${start} to ${end}`;
	}}
>
	<DateRangePicker
		label="Stay (required)"
		startLabel="Check-in"
		endLabel="Check-out"
		buttonLabel="Choose dates"
		previousMonthLabel="Previous month"
		nextMonthLabel="Next month"
		startName="check-in"
		endName="check-out"
		min="2026-03-02"
		required
		description="At least one night, as MM/DD/YYYY."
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

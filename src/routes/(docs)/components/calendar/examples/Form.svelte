<script lang="ts">
	import { Button, Calendar, FieldGroup } from '@dan-livingston/ui';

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
	<FieldGroup>
		<!-- At its own width: stretched, its day columns spread apart and a week gets harder to scan. -->
		<Calendar
			label="Check-in (required)"
			previousMonthLabel="Previous month"
			nextMonthLabel="Next month"
			name="check-in"
			month="2026-03"
			min="2026-03-02"
			required
			description="Monday to Friday."
			{error}
			style="justify-self: start"
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Book</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Booked: {submitted || 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>

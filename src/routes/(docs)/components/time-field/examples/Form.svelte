<script lang="ts">
	import { Button, TimeField } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const start = data.get('start') as string;
		const end = data.get('end') as string;
		error = end && end <= start ? 'End after the meeting starts' : undefined;
		submitted = error ? '' : `${start} to ${end || 'open-ended'}`;
	}}
>
	<TimeField label="Starts" name="start" required min="08:00" max="18:00" step={15} />
	<TimeField
		label="Ends"
		name="end"
		min="08:00"
		max="18:00"
		step={15}
		description="Leave empty for an open-ended meeting."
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

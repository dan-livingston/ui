<script lang="ts">
	import { Button, Slider } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const volume = Number(new FormData(event.currentTarget).get('volume'));
		error = volume > 80 ? 'Keep it at 80% or below during quiet hours' : undefined;
		submitted = error ? '' : `${volume}%`;
	}}
>
	<Slider
		label="Alert volume"
		name="volume"
		value={50}
		step={5}
		valueText={(value) => `${value}%`}
		description="Quiet hours start at 10 pm."
		{error}
	/>
	<Button type="submit">Save</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Saved: {submitted || 'nothing yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

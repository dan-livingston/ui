<script lang="ts">
	import { Button, FieldGroup, Slider } from '@dan-livingston/ui';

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
	<FieldGroup>
		<Slider
			label="Alert volume"
			name="volume"
			value={50}
			step={5}
			valueText={(value) => `${value}%`}
			description="Quiet hours start at 10 pm."
			{error}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Save</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Saved: {submitted || 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>

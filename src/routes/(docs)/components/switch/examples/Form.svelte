<script lang="ts">
	import { Button, FieldGroup, Switch } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		error = data.has('releases') ? undefined : 'Turn this on to hear about the beta first';
		submitted = error ? '' : [...data.keys()].join(', ');
	}}
>
	<FieldGroup>
		<Switch
			label="Email me about new releases"
			name="releases"
			checked
			description="Beta testers need these emails."
			{error}
		/>
		<Switch
			label="I accept the terms of service"
			name="terms"
			required
			description="You can't create an account without accepting them."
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

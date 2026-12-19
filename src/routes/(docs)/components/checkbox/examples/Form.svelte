<script lang="ts">
	import { Button, Checkbox, FieldGroup } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		error = data.has('beta') ? undefined : 'Join the beta to get early access';
		submitted = error ? '' : [...data.keys()].join(', ');
	}}
>
	<FieldGroup>
		<Checkbox
			label="Join the beta"
			name="beta"
			checked
			description="Beta builds may be unstable."
			{error}
		/>
		<Checkbox
			label="I accept the terms of service"
			name="terms"
			required
			description="You can't create an account without accepting them."
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Create account</Button>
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

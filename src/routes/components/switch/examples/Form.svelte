<script lang="ts">
	import { Button, Switch } from '@dan-livingston/ui';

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

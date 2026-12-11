<script lang="ts">
	import { Button, Checkbox } from '@dan-livingston/ui';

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
	<Button type="submit">Create account</Button>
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

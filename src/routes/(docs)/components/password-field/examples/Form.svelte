<script lang="ts">
	import { Button, PasswordField, TextField } from '@dan-livingston/ui';

	let error: string | undefined = $state();
	let signedIn = $state(false);
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const password = new FormData(event.currentTarget).get('password') as string;
		error = password.length >= 8 ? undefined : 'That password is too short.';
		signedIn = !error;
	}}
>
	<TextField label="Email" name="email" type="email" autocomplete="email" required />
	<PasswordField
		label="Password"
		name="password"
		showLabel="Show password"
		required
		description="At least 8 characters."
		{error}
	/>
	<Button type="submit">Sign in</Button>
	<Button type="reset">Reset</Button>
</form>
<p>{signedIn ? 'Signed in.' : 'Not signed in yet.'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

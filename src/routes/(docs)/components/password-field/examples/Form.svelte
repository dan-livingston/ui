<script lang="ts">
	import { Button, FieldGroup, PasswordField, TextField } from '@dan-livingston/ui';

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
	<FieldGroup>
		<TextField label="Email" name="email" type="email" autocomplete="email" required />
		<PasswordField
			label="Password"
			name="password"
			showLabel="Show password"
			required
			description="At least 8 characters."
			{error}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Sign in</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>{signedIn ? 'Signed in.' : 'Not signed in yet.'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>

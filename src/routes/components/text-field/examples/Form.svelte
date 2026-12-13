<script lang="ts">
	import { Button, TextField } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const email = data.get('email') as string;
		error = email.endsWith('@example.com') ? undefined : 'Use your example.com address';
		submitted = error ? '' : `${data.get('name') as string} <${email}>`;
	}}
>
	<TextField label="Name" name="name" required autocomplete="name" />
	<TextField
		label="Work email"
		name="email"
		type="email"
		required
		autocomplete="email"
		description="We send the invite here."
		{error}
	/>
	<Button type="submit">Invite</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Invited: {submitted || 'nobody yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

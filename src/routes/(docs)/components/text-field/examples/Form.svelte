<script lang="ts">
	import { Button, FieldGroup, TextField } from '@dan-livingston/ui';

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
	<FieldGroup>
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
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Invite</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Invited: {submitted || 'nobody yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>

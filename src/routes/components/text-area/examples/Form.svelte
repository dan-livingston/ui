<script lang="ts">
	import { Button, TextArea, TextField } from '@dan-livingston/ui';

	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		const data = new FormData(event.currentTarget);
		const message = (data.get('message') as string).trim();
		error = message.length >= 20 ? undefined : 'Write at least 20 characters';
		submitted = error ? '' : `${data.get('name') as string}: ${message}`;
	}}
>
	<TextField label="Name" name="name" required autocomplete="name" />
	<TextArea
		label="Message"
		name="message"
		required
		description="We reply within a working day."
		{error}
	/>
	<Button type="submit">Send</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Sent: {submitted || 'nothing yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

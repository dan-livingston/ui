<script lang="ts">
	import { Button, FieldGroup, TextArea, TextField } from '@dan-livingston/ui';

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
	<FieldGroup>
		<TextField label="Name" name="name" required autocomplete="name" />
		<TextArea
			label="Message"
			name="message"
			required
			description="We reply within a working day."
			{error}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Send</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Sent: {submitted || 'nothing yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>

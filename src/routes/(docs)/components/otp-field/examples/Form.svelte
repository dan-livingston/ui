<script lang="ts">
	import { Button, FieldGroup, OtpField } from '@dan-livingston/ui';

	let form: HTMLFormElement | undefined = $state();
	let submitted = $state('');
	let error: string | undefined = $state();
</script>

<form
	bind:this={form}
	onsubmit={(event) => {
		event.preventDefault();
		const code = new FormData(event.currentTarget).get('code') as string;
		error = code === '123456' ? undefined : 'That code isn’t right. Try 123456.';
		submitted = error ? '' : code;
	}}
>
	<FieldGroup>
		<OtpField
			label="Verification code"
			name="code"
			required
			description="We texted a 6-digit code to your phone. We check it as soon as you enter the last digit."
			{error}
			oncomplete={() => form?.requestSubmit()}
		/>
		{#snippet actions()}
			<Button type="reset">Reset</Button>
			<Button type="submit">Verify</Button>
		{/snippet}
	</FieldGroup>
</form>
<p>Verified: {submitted || 'not yet'}</p>

<style>
	/* Fills its row where a flex row would size it to its content, so its fields fill it too. */
	form {
		inline-size: 100%;
	}
</style>

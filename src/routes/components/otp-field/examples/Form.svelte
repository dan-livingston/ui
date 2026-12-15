<script lang="ts">
	import { Button, OtpField } from '@dan-livingston/ui';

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
	<OtpField
		label="Verification code"
		name="code"
		required
		description="We texted a 6-digit code to your phone. We check it as soon as you enter the last digit."
		{error}
		oncomplete={() => form?.requestSubmit()}
	/>
	<Button type="submit">Verify</Button>
	<Button type="reset">Reset</Button>
</form>
<p>Verified: {submitted || 'not yet'}</p>

<style>
	form {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

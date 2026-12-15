<script lang="ts">
	import { OtpField } from '@dan-livingston/ui';

	let code = $state('');
	let checked = $state('');
</script>

<OtpField
	label="Verification code"
	description="The 6 digits we texted you."
	bind:value={code}
	oncomplete={(complete: string) => {
		checked = complete;
	}}
/>
<p>Typed: {code || 'nothing yet'}. Checking: {checked || 'nothing yet'}.</p>

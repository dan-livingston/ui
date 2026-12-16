<script lang="ts">
	import { PasswordField } from '@dan-livingston/ui';

	let password = $state('');
</script>

<PasswordField label="Password" showLabel="Show password" bind:value={password} />
<p>{password.length} characters</p>

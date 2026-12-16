<script lang="ts">
	import { PasswordField } from '@dan-livingston/ui';

	let visible = $state(true);
</script>

<PasswordField
	label="Wi-Fi password"
	showLabel="Show password"
	value="kettle-on-at-four"
	bind:visible
/>
<p>The password is {visible ? 'shown' : 'hidden'}.</p>

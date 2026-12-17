<script lang="ts">
	import { PasswordField } from '@dan-livingston/ui';
</script>

<PasswordField
	label="New password"
	showLabel="Show password"
	autocomplete="new-password"
	minlength={12}
	description="At least 12 characters. A phrase of four unrelated words is strong."
/>

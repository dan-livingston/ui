<script lang="ts">
	import { PasswordField } from '@dan-livingston/ui';
</script>

<div class="fields">
	<PasswordField label="Password" showLabel="Show password" value="hunter22" disabled />
	<PasswordField label="Saved password" showLabel="Show password" value="swordfish" readonly />
</div>

<style>
	.fields {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}
</style>

<script lang="ts">
	import { OtpField } from '@dan-livingston/ui';
</script>

<div class="brand">
	<OtpField label="Verification code" description="The 6 digits we texted you." value="4829" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(55% 0.05 165), oklch(60% 0.06 165));
		--ui-radius-md: 0;
	}
</style>

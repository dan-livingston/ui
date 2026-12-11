<script lang="ts">
	import { Alert } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Alert>Your session expires in two minutes.</Alert>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
	}
</style>

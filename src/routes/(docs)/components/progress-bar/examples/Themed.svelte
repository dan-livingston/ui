<script lang="ts">
	import { ProgressBar } from '@dan-livingston/ui';
</script>

<div class="brand">
	<ProgressBar value={40} label="Uploading" valueText="40%" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-sm: 8px;
	}
</style>

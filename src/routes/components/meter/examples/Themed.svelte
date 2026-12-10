<script lang="ts">
	import { Meter } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Meter value={40} label="Storage" valueText="40%" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-sm: 8px;
	}
</style>

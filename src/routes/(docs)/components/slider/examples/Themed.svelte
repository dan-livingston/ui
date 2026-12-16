<script lang="ts">
	import { Slider } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Slider label="Volume" value={40} valueText={(value) => `${value}%`} />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-sm: 8px;
	}
</style>

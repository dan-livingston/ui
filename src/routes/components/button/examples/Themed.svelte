<script lang="ts">
	import { Button } from '@dan-livingston/ui';

	let pressed = $state(true);
</script>

<div class="brand">
	<Button bind:pressed>Pinned</Button>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 12px;
	}
</style>

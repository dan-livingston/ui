<script lang="ts">
	import { Spinner } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Spinner label="Loading" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
	}
</style>

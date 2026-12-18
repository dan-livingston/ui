<script lang="ts">
	import { Kbd } from '@dan-livingston/ui';
</script>

<p class="brand">Press <Kbd keys={['Ctrl', 'K']} /> to search.</p>

<style>
	.brand {
		--ui-radius-sm: 8px;
		--ui-border-width: 2px;
		color: light-dark(oklch(45% 0.1 165), oklch(80% 0.1 165));
	}
</style>

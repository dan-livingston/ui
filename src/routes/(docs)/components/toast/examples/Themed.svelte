<script lang="ts">
	import { Button, Toast, type ToastItem } from '@dan-livingston/ui';

	let toasts: ToastItem[] = $state([]);
	let saves = 0;
</script>

<div class="brand">
	<Button onclick={() => toasts.push({ id: `save-${++saves}`, message: 'Draft saved.' })}>
		Save draft
	</Button>
	<Toast label="Draft notifications" dismissLabel="Dismiss" bind:toasts />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-border: light-dark(oklch(55% 0.08 165), oklch(60% 0.08 165));
		--ui-radius-md: 12px;
	}
</style>

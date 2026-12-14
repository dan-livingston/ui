<script lang="ts">
	import { Button, Popover } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Popover closeLabel="Close" --popover-max-inline-size="14rem">
		{#snippet trigger()}
			Share
		{/snippet}
		{#snippet heading()}
			Share file
		{/snippet}
		<p class="text">Anyone with the link can view this file.</p>
		<Button>Copy link</Button>
	</Popover>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-bg: light-dark(oklch(98% 0.01 165), oklch(24% 0.02 165));
		--ui-radius-md: 12px;
	}

	.text {
		margin-block: 0 var(--ui-space-2);
	}
</style>

<script lang="ts">
	import { Button, Tooltip, type TooltipTrigger } from '@dan-livingston/ui';
</script>

<div class="brand">
	<Tooltip text="Rounder, with more room">
		{#snippet children(trigger: TooltipTrigger)}
			<Button {...trigger()}>Hover me</Button>
		{/snippet}
	</Tooltip>
</div>

<style>
	.brand {
		--ui-radius-sm: 8px;
		--ui-space-2: 0.75rem;
	}
</style>

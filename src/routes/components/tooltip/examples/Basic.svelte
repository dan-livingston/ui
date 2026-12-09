<script lang="ts">
	import { Button, Tooltip, type TooltipTrigger } from '@dan-livingston/ui';
</script>

<Tooltip text="Copy to clipboard">
	{#snippet children(trigger: TooltipTrigger)}
		<Button {...trigger()} aria-label="Copy">
			<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
				<rect x="5" y="5" width="8" height="8" rx="1" />
				<path d="M3 11V4a1 1 0 0 1 1-1h7" />
			</svg>
		</Button>
	{/snippet}
</Tooltip>

<style>
	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>

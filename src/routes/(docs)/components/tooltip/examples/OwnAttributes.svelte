<script lang="ts">
	import { Button, Tooltip, type TooltipTrigger } from '@dan-livingston/ui';
</script>

<p id="shortcut-hint">Press Ctrl+S to save.</p>
<Tooltip text="Saves the draft">
	{#snippet children(trigger: TooltipTrigger)}
		<Button {...trigger({ 'aria-describedby': 'shortcut-hint', style: 'min-inline-size: 6rem' })}>
			Save
		</Button>
	{/snippet}
</Tooltip>

<script lang="ts">
	import { Button, Tooltip, type TooltipTrigger } from '@dan-livingston/ui';
</script>

<Tooltip text="Shown at once on hover" delay={0}>
	{#snippet children(trigger: TooltipTrigger)}
		<Button {...trigger()}>No delay</Button>
	{/snippet}
</Tooltip>
<Tooltip text="Shown after a second" delay={1000}>
	{#snippet children(trigger: TooltipTrigger)}
		<Button {...trigger()}>Slow</Button>
	{/snippet}
</Tooltip>

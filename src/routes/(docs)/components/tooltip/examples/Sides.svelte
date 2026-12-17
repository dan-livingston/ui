<script lang="ts">
	import {
		Button,
		Tooltip,
		type TooltipAlign,
		type TooltipSide,
		type TooltipTrigger
	} from '@dan-livingston/ui';

	const sides: TooltipSide[] = ['top', 'bottom', 'start', 'end'];
	const aligns: TooltipAlign[] = ['start', 'center', 'end'];
</script>

{#each sides as side (side)}
	<Tooltip text="Shown at the {side}" {side}>
		{#snippet children(trigger: TooltipTrigger)}
			<Button {...trigger()}>{side}</Button>
		{/snippet}
	</Tooltip>
{/each}

{#each aligns as align (align)}
	<Tooltip text="Below, lined up with the trigger's {align}" side="bottom" {align}>
		{#snippet children(trigger: TooltipTrigger)}
			<Button {...trigger()}>Align {align}</Button>
		{/snippet}
	</Tooltip>
{/each}

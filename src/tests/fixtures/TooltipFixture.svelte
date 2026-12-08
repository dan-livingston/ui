<!--
	Tooltips on a plain button, or on the library's Button with `withButton`, so a server render
	driven from the browser, where props must be serializable, can still give them a trigger.
	`copies` renders several side by side. `triggerDescribedBy` and `triggerStyle` are the trigger's own.
-->
<script lang="ts">
	import { Button, Tooltip, type TooltipProps, type TooltipTrigger } from '#lib';

	let {
		label = 'Copy',
		withButton = false,
		copies = 1,
		triggerDescribedBy,
		triggerStyle,
		ref = $bindable(),
		...props
	}: Omit<TooltipProps, 'children'> & {
		label?: string;
		withButton?: boolean;
		copies?: number;
		triggerDescribedBy?: string;
		triggerStyle?: string;
	} = $props();
</script>

{#snippet button(trigger: TooltipTrigger)}
	{@const attributes = trigger({ 'aria-describedby': triggerDescribedBy, style: triggerStyle })}
	{#if withButton}
		<Button {...attributes}>{label}</Button>
	{:else}
		<button type="button" {...attributes}>{label}</button>
	{/if}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Tooltip {...props} bind:ref children={button} />
{/each}

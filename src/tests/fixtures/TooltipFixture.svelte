<!--
	Tooltips on a plain button, or on the library's Button with `withButton`, so a server render
	driven from the browser, where props must be serializable, can still give them a trigger.
	`copies` renders several side by side.
-->
<script lang="ts">
	import { Button, Tooltip, type TooltipProps, type TooltipTrigger } from '#lib';

	let {
		label = 'Copy',
		withButton = false,
		copies = 1,
		ref = $bindable(),
		...props
	}: Omit<TooltipProps, 'children'> & {
		label?: string;
		withButton?: boolean;
		copies?: number;
	} = $props();
</script>

{#snippet trigger(attributes: TooltipTrigger)}
	{#if withButton}
		<Button {...attributes}>{label}</Button>
	{:else}
		<button type="button" {...attributes}>{label}</button>
	{/if}
{/snippet}

{#each { length: copies }, copy (copy)}
	<Tooltip {...props} bind:ref children={trigger} />
{/each}

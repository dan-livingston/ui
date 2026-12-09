<!--
	Alert dialogs whose heading and actions are plain text, so a server render driven from the
	browser, where props must be serializable, can still give them snippets. `actionLabels` names
	the action buttons, each its own item in the row. `copies` renders several side by side, to
	check their IDs differ.
-->
<script lang="ts">
	import { AlertDialog, Button, type AlertDialogProps } from '#lib';

	let {
		headingText = 'Delete file',
		actionLabels = ['Delete'],
		copies = 1,
		...props
	}: Omit<AlertDialogProps, 'heading' | 'actions' | 'description' | 'cancelLabel'> &
		Partial<Pick<AlertDialogProps, 'description' | 'cancelLabel'>> & {
			headingText?: string;
			actionLabels?: string[];
			copies?: number;
		} = $props();
</script>

{#snippet heading()}
	{headingText}
{/snippet}

{#snippet labelledActions()}
	{#each actionLabels as label (label)}
		<Button>{label}</Button>
	{/each}
{/snippet}

{#each { length: copies }, copy (copy)}
	<AlertDialog
		description="The file is gone for good."
		cancelLabel="Keep"
		{...props}
		{heading}
		actions={actionLabels.length ? labelledActions : undefined}
	/>
{/each}

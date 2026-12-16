<script lang="ts">
	import { AlertDialog, Button } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Delete file</Button>
<AlertDialog
	bind:open
	description="“Quarterly report.pdf” will be deleted for everyone it’s shared with."
	cancelLabel="Cancel"
>
	{#snippet heading()}
		Delete file?
	{/snippet}
	{#snippet actions()}
		<Button onclick={() => (open = false)}>Delete</Button>
	{/snippet}
</AlertDialog>

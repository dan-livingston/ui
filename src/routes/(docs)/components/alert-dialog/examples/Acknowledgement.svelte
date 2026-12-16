<script lang="ts">
	import { AlertDialog, Button } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Sign in</Button>
<AlertDialog
	bind:open
	description="You were signed out after 30 minutes without activity."
	cancelLabel="OK"
>
	{#snippet heading()}
		Session expired
	{/snippet}
</AlertDialog>

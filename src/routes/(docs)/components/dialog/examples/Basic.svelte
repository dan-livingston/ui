<script lang="ts">
	import { Button, Dialog } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Delete file</Button>
<Dialog bind:open>
	{#snippet heading()}
		Delete file
	{/snippet}
	<p>“Quarterly report.pdf” will be deleted for everyone it’s shared with.</p>
	<div class="actions">
		<Button onclick={() => (open = false)}>Cancel</Button>
		<Button onclick={() => (open = false)}>Delete</Button>
	</div>
</Dialog>

<style>
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--ui-space-2);
	}
</style>

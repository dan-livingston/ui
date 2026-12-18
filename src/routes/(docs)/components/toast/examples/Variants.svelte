<script lang="ts">
	import { Button, Toast, createToaster } from '@dan-livingston/ui';

	const toaster = createToaster();
</script>

<div class="actions">
	<Button onclick={() => toaster.show('Draft saved.')}>Neutral</Button>
	<Button onclick={() => toaster.success('Payment received.')}>Success</Button>
	<Button onclick={() => toaster.warning('Storage is almost full.')}>Warning</Button>
	<Button onclick={() => toaster.danger('Upload failed: the file is over 10 MB.')}>Danger</Button>
</div>
<Toast label="Account notifications" dismissLabel="Dismiss" bind:toasts={toaster.toasts} />

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}
</style>

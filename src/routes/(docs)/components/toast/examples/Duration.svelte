<script lang="ts">
	import { Button, Toast, type ToastItem } from '@dan-livingston/ui';

	let toasts: ToastItem[] = $state([]);
	let attempts = 0;
</script>

<div class="actions">
	<Button onclick={() => toasts.push({ id: `copy-${++attempts}`, message: 'Link copied.' })}>
		Copy link
	</Button>
	<Button
		onclick={() =>
			toasts.push({
				id: `upload-${++attempts}`,
				message: 'Upload failed: the file is over 10 MB.',
				duration: Infinity
			})}
	>
		Upload file
	</Button>
</div>
<Toast label="File notifications" dismissLabel="Dismiss" duration={3000} bind:toasts />

<style>
	.actions {
		display: flex;
		gap: var(--ui-space-2);
	}
</style>

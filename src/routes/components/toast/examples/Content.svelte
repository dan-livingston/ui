<script lang="ts">
	import { Button, Toast, type ToastItem } from '@dan-livingston/ui';

	let toasts: ToastItem[] = $state([]);
	let archived = $state(false);
</script>

<Button
	disabled={archived}
	onclick={() => {
		archived = true;
		toasts.push({ id: 'archived', message: 'Conversation archived.' });
	}}
>
	{archived ? 'Archived' : 'Archive conversation'}
</Button>
<Toast label="Inbox notifications" dismissLabel="Dismiss" bind:toasts>
	{#snippet toast(item: ToastItem, dismiss: () => void)}
		<span class="with-action">
			{item.message}
			<Button
				onclick={() => {
					archived = false;
					dismiss();
				}}
			>
				Undo
			</Button>
		</span>
	{/snippet}
</Toast>

<style>
	.with-action {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
	}
</style>

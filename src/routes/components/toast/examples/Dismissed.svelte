<script lang="ts">
	import { Button, Toast, type ToastItem } from '@dan-livingston/ui';

	let toasts: ToastItem[] = $state([]);
	let dismissed = $state(0);
	let invites = 0;
</script>

<div class="stack">
	<Button onclick={() => toasts.push({ id: `invite-${++invites}`, message: 'Invitation sent.' })}>
		Send invitation
	</Button>
	<p>Dismissed: {dismissed}</p>
</div>
<Toast
	label="Invitation notifications"
	dismissLabel="Dismiss"
	bind:toasts
	ondismiss={() => dismissed++}
/>

<style>
	.stack {
		display: grid;
		justify-items: start;
		gap: var(--ui-space-3);
	}

	p {
		margin: 0;
	}
</style>

<script lang="ts">
	import { Button, Dialog } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<Button onclick={() => (open = true)}>Leave the team</Button>
<Dialog
	bind:open
	description="You’ll lose access to the team’s files until someone invites you back."
>
	{#snippet heading()}
		Leave the team?
	{/snippet}
	<div class="actions">
		<Button onclick={() => (open = false)}>Stay</Button>
		<Button onclick={() => (open = false)}>Leave</Button>
	</div>
</Dialog>

<style>
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--ui-space-2);
	}
</style>

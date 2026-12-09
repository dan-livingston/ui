<script lang="ts">
	import { Button, Dialog } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<div class="brand">
	<Button onclick={() => (open = true)}>Delete file</Button>
	<Dialog bind:open closeLabel="Close" description="This can’t be undone.">
		{#snippet heading()}
			Delete file
		{/snippet}
		<div class="actions">
			<Button onclick={() => (open = false)}>Cancel</Button>
			<Button onclick={() => (open = false)}>Delete</Button>
		</div>
	</Dialog>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-bg: light-dark(oklch(98% 0.01 165), oklch(24% 0.02 165));
		--ui-radius-md: 12px;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--ui-space-2);
	}
</style>

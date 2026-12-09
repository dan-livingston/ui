<script lang="ts">
	import { AlertDialog, Button } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<div class="brand">
	<Button onclick={() => (open = true)}>Delete file</Button>
	<AlertDialog bind:open description="This can’t be undone." cancelLabel="Cancel">
		{#snippet heading()}
			Delete file?
		{/snippet}
		{#snippet actions()}
			<Button onclick={() => (open = false)}>Delete</Button>
		{/snippet}
	</AlertDialog>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-bg: light-dark(oklch(98% 0.01 165), oklch(24% 0.02 165));
		--ui-radius-md: 12px;
	}
</style>

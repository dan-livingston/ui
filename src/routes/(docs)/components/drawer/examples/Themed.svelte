<script lang="ts">
	import { Button, Drawer } from '@dan-livingston/ui';

	let open = $state(false);
</script>

<div class="brand">
	<Button onclick={() => (open = true)}>Filters</Button>
	<Drawer bind:open closeLabel="Close" description="Filters apply to every folder.">
		{#snippet heading()}
			Filters
		{/snippet}
		<div class="actions">
			<Button onclick={() => (open = false)}>Apply</Button>
		</div>
	</Drawer>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-bg: light-dark(oklch(98% 0.01 165), oklch(24% 0.02 165));
		--ui-color-backdrop: light-dark(oklch(30% 0.05 165 / 0.4), oklch(0% 0 none / 0.6));
	}

	.actions {
		display: flex;
		justify-content: flex-end;
	}
</style>

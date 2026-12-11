<script lang="ts">
	import { ContextMenu, type ContextMenuEntry } from '@dan-livingston/ui';

	const actions: ContextMenuEntry[] = Array.from({ length: 12 }, (_, index) => ({
		value: `layer-${index + 1}`,
		label: `Select layer ${index + 1}`
	}));
</script>

<div class="brand">
	<ContextMenu label="Layers" items={actions} --context-menu-max-block-size="12rem">
		<div class="area">Right-click for the layers</div>
	</ContextMenu>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 0;
		--ui-radius-sm: 0;
	}

	.brand .area {
		display: grid;
		place-items: center;
		min-block-size: 8rem;
		padding: var(--ui-space-4);
		border: var(--ui-border-width) dashed var(--ui-color-border);
		border-radius: var(--ui-radius-md);
	}
</style>

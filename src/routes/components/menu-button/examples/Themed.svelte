<script lang="ts">
	import { MenuButton, type MenuButtonEntry } from '@dan-livingston/ui';

	const actions: MenuButtonEntry[] = Array.from({ length: 12 }, (_, index) => ({
		value: `layer-${index + 1}`,
		label: `Select layer ${index + 1}`
	}));
</script>

<div class="brand">
	<MenuButton items={actions} --menu-button-max-block-size="12rem">Layers</MenuButton>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 0;
		--ui-radius-sm: 0;
	}
</style>

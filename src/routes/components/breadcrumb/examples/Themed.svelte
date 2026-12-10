<script lang="ts">
	import { Breadcrumb } from '@dan-livingston/ui';

	const trail = [
		{ label: 'Home', href: 'https://example.com/' },
		{ label: 'Garden', href: 'https://example.com/garden' },
		{ label: 'Tools', href: 'https://example.com/garden/tools' },
		{ label: 'Pruning shears', href: 'https://example.com/garden/tools/pruning-shears' }
	];
</script>

<div class="brand">
	<Breadcrumb items={trail} label="Themed breadcrumb" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-space-2: 0.75rem;
	}
</style>

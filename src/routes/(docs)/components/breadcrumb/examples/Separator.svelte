<script lang="ts">
	import { Breadcrumb } from '@dan-livingston/ui';

	const trail = [
		{ label: 'Home', href: 'https://example.com/' },
		{ label: 'Garden', href: 'https://example.com/garden' },
		{ label: 'Tools', href: 'https://example.com/garden/tools' },
		{ label: 'Pruning shears', href: 'https://example.com/garden/tools/pruning-shears' }
	];
</script>

<Breadcrumb items={trail} label="Breadcrumb with dots">
	{#snippet separator()}
		•
	{/snippet}
</Breadcrumb>

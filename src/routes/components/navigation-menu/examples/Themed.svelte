<script lang="ts">
	import { NavigationMenu } from '@dan-livingston/ui';

	const items = [
		{ label: 'Home', href: 'https://example.com/' },
		{
			label: 'Garden',
			links: [
				{ label: 'Plants', href: 'https://example.com/garden/plants' },
				{ label: 'Tools', href: 'https://example.com/garden/tools' }
			]
		},
		{ label: 'Contact', href: 'https://example.com/contact' }
	];
</script>

<div class="brand">
	<NavigationMenu {items} label="Themed" current="https://example.com/" />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-radius-md: 1rem;
	}
</style>

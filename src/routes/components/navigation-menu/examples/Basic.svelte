<script lang="ts">
	import { NavigationMenu } from '@dan-livingston/ui';

	const items = [
		{ label: 'Home', href: 'https://example.com/' },
		{
			label: 'Garden',
			links: [
				{ label: 'Plants', href: 'https://example.com/garden/plants' },
				{ label: 'Tools', href: 'https://example.com/garden/tools' },
				{ label: 'Seeds', href: 'https://example.com/garden/seeds' }
			]
		},
		{
			label: 'Learn',
			links: [
				{ label: 'Guides', href: 'https://example.com/learn/guides' },
				{ label: 'Planting calendar', href: 'https://example.com/learn/calendar' }
			]
		},
		{ label: 'Contact', href: 'https://example.com/contact' }
	];
</script>

<NavigationMenu {items} label="Main" current="https://example.com/garden/tools" />

<script lang="ts">
	import { NavigationMenu, type NavigationMenuItem } from '@dan-livingston/ui';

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

<NavigationMenu {items} label="Main with a home icon">
	{#snippet item(entry: NavigationMenuItem)}
		<span class="item">
			{#if 'href' in entry && entry.href === 'https://example.com/'}
				<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
					<path d="M2 8l6-5 6 5M4 7v6h8V7" />
				</svg>
			{/if}
			{entry.label}
		</span>
	{/snippet}
</NavigationMenu>

<style>
	.item {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
	}

	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>

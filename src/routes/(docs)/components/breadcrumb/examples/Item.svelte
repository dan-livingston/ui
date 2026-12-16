<script lang="ts">
	import { Breadcrumb, type BreadcrumbItem } from '@dan-livingston/ui';

	const trail = [
		{ label: 'Home', href: 'https://example.com/' },
		{ label: 'Garden', href: 'https://example.com/garden' },
		{ label: 'Tools', href: 'https://example.com/garden/tools' },
		{ label: 'Pruning shears', href: 'https://example.com/garden/tools/pruning-shears' }
	];
</script>

<Breadcrumb items={trail} label="Breadcrumb with a home icon">
	{#snippet item(page: BreadcrumbItem)}
		<span class="item">
			{#if page.href === 'https://example.com/'}
				<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
					<path d="M2 8l6-5 6 5M4 7v6h8V7" />
				</svg>
			{/if}
			{page.label}
		</span>
	{/snippet}
</Breadcrumb>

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

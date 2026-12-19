<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'Recent', href: 'https://example.com/recent' },
				{ label: 'Shared with me', href: 'https://example.com/shared' },
				{ label: 'Trash', href: 'https://example.com/trash' }
			]
		}
	];
</script>

<Sidebar aria-label="Files">
	{#snippet toggle()}
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2 4h12M2 8h12M2 12h12" />
		</svg>
		Files
	{/snippet}
	<NavList {sections} />
</Sidebar>

<style>
	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
</style>

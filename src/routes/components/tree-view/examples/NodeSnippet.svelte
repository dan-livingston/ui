<script lang="ts">
	import { TreeView, type TreeViewNode } from '@dan-livingston/ui';

	const files = [
		{
			value: 'src',
			label: 'src',
			children: [
				{ value: 'index', label: 'index.ts' },
				{ value: 'utils', label: 'utils.ts' }
			]
		},
		{ value: 'readme', label: 'README.md' }
	];
</script>

<TreeView label="Files" nodes={files} expanded={['src']}>
	{#snippet node(file: TreeViewNode)}
		<span class="file">
			<svg viewBox="0 0 16 16" aria-hidden="true">
				{#if file.children}
					<path d="M2 4h4l1.5 1.5H14v7H2z" />
				{:else}
					<path d="M4 2h5l3 3v9H4z" />
				{/if}
			</svg>
			{file.label}
		</span>
	{/snippet}
</TreeView>

<style>
	.file {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	svg {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
</style>

<script module lang="ts">
	import type { StoryContext } from '@storybook/sveltekit';
	import { expect, fn } from 'storybook/test';
	import { TreeView, type TreeViewNode } from '#lib';
	import preview from '../../../.storybook/preview';

	const files: TreeViewNode[] = [
		{
			value: 'src',
			label: 'src',
			children: [
				{
					value: 'lib',
					label: 'lib',
					children: [
						{ value: 'index', label: 'index.ts' },
						{ value: 'tree', label: 'tree.ts' }
					]
				},
				{ value: 'app', label: 'app.html' }
			]
		},
		{ value: 'static', label: 'static', children: [{ value: 'favicon', label: 'favicon.png' }] },
		{ value: 'package', label: 'package.json' },
		{ value: 'readme', label: 'README.md' }
	];

	const withDisabled: TreeViewNode[] = files.map((node) =>
		node.value === 'static' ? { ...node, disabled: true } : node
	);

	const arabicFiles: TreeViewNode[] = [
		{
			value: 'documents',
			label: 'المستندات',
			children: [
				{ value: 'reports', label: 'التقارير', children: [{ value: 'q1', label: 'الربع الأول' }] },
				{ value: 'notes', label: 'الملاحظات' }
			]
		},
		{ value: 'photos', label: 'الصور', children: [] },
		{ value: 'readme', label: 'اقرأني' }
	];

	/** A deep, wide tree with long labels. */
	const manyFiles: TreeViewNode[] = Array.from({ length: 6 }, (_, folder) => ({
		value: `folder-${folder}`,
		label: `Folder ${folder + 1} with a long name that runs on past the edge of a narrow sidebar`,
		children: Array.from({ length: 4 }, (_, sub) => ({
			value: `folder-${folder}-${sub}`,
			label: `Subfolder ${sub + 1}`,
			children: Array.from({ length: 5 }, (_, file) => ({
				value: `file-${folder}-${sub}-${file}`,
				label: `File ${file + 1}.txt`
			}))
		}))
	}));

	async function focusNode({ canvas, userEvent }: StoryContext) {
		await userEvent.tab();
		const tabStop = canvas.getAllByRole('treeitem').find((item) => item.tabIndex === 0);
		await expect(tabStop).toHaveFocus();
	}

	const { Story } = preview.meta({
		title: 'Components/TreeView',
		component: TreeView,
		tags: ['autodocs'],
		args: {
			label: 'Files',
			nodes: files,
			onchange: fn()
		},
		argTypes: {
			nodes: { control: false },
			expanded: { control: false },
			node: { control: false },
			ref: { control: false },
			class: { control: false },
			onchange: { control: false }
		}
	});
</script>

{#snippet fileNode(node: TreeViewNode)}
	<span class="file-node">
		<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
			{#if node.children}
				<path d="M2 4h4l1.5 1.5H14v7H2z" />
			{:else}
				<path d="M4 2h5l3 3v9H4z" />
			{/if}
		</svg>
		{node.label}
	</span>
{/snippet}

<Story name="Default" />

<Story name="Focused" play={focusNode} />

<Story name="Expanded" args={{ expanded: ['src', 'lib', 'static'] }} play={focusNode} />

<Story name="With value" args={{ value: 'tree', expanded: ['src', 'lib'] }} />

<Story
	name="Disabled node"
	args={{ nodes: withDisabled, value: 'favicon', expanded: ['static'] }}
	play={focusNode}
/>

<Story name="Node snippet" args={{ node: fileNode, expanded: ['src', 'lib'] }} />

<Story
	name="Many nodes"
	args={{
		nodes: manyFiles,
		expanded: ['folder-0', 'folder-0-0'],
		style: 'max-inline-size: 16rem'
	}}
/>

<Story
	name="Right to left"
	args={{ nodes: arabicFiles, label: 'الملفات', value: 'q1', expanded: ['documents', 'reports'] }}
	play={focusNode}
>
	{#snippet template(args)}
		<div dir="rtl" lang="ar">
			<TreeView {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Themed" args={{ value: 'lib', expanded: ['src'] }} play={focusNode}>
	{#snippet template(args)}
		<div class="brand">
			<TreeView {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Forced dark subtree" args={{ value: 'lib', expanded: ['src'] }} play={focusNode}>
	{#snippet template(args)}
		<div class="forced-dark">
			<TreeView {...args} />
		</div>
	{/snippet}
</Story>

<style>
	.file-node {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.icon {
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
</style>

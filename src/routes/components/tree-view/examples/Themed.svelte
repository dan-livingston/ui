<script lang="ts">
	import { TreeView } from '@dan-livingston/ui';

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

<div class="brand">
	<TreeView label="Files" nodes={files} value="index" expanded={['src']} />
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
	}
</style>

<script lang="ts">
	import { TreeView } from '@dan-livingston/ui';

	const files = [
		{
			value: 'src',
			label: 'src',
			children: [{ value: 'index', label: 'index.ts' }]
		},
		{
			value: 'build',
			label: 'build',
			disabled: true,
			children: [{ value: 'bundle', label: 'bundle.js' }]
		},
		{ value: 'readme', label: 'README.md' }
	];
</script>

<TreeView label="Files" nodes={files} />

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

	let value = $state('utils');
	let expanded = $state(['src']);
</script>

<TreeView label="Files" nodes={files} bind:value bind:expanded />
<p>Selected: {value}</p>
<p>Expanded: {expanded.join(', ') || 'none'}</p>

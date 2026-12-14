<script lang="ts">
	import { TreeView } from '@dan-livingston/ui';

	const files = [
		{
			value: 'src',
			label: 'src',
			children: [
				{
					value: 'lib',
					label: 'lib',
					children: [
						{ value: 'index', label: 'index.ts' },
						{ value: 'utils', label: 'utils.ts' }
					]
				},
				{ value: 'app', label: 'app.html' }
			]
		},
		{ value: 'static', label: 'static', children: [{ value: 'favicon', label: 'favicon.png' }] },
		{ value: 'readme', label: 'README.md' }
	];
</script>

<TreeView label="Files" nodes={files} expanded={['src']} />

<script lang="ts">
	import { ContextMenu, type ContextMenuEntry } from '@dan-livingston/ui';

	const settings: ContextMenuEntry[] = [
		{ type: 'checkbox', value: 'grid', label: 'Show grid' },
		{ type: 'checkbox', value: 'rulers', label: 'Show rulers' },
		{ type: 'separator' },
		{
			type: 'radio-group',
			label: 'Zoom',
			items: [
				{ value: 'fit', label: 'Fit' },
				{ value: '100', label: '100%' },
				{ value: '200', label: '200%' }
			]
		}
	];

	let checked = $state(['grid', 'fit']);
</script>

<ContextMenu label="View" items={settings} bind:checked>
	<div class="area">Right-click the canvas</div>
</ContextMenu>
<p>Checked: {checked.join(', ')}</p>

<style>
	.area {
		display: grid;
		place-items: center;
		min-block-size: 8rem;
		padding: var(--ui-space-4);
		border: var(--ui-border-width) dashed var(--ui-color-border);
		border-radius: var(--ui-radius-md);
	}
</style>

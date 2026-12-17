<script lang="ts">
	import { MenuButton, type MenuButtonEntry } from '@dan-livingston/ui';

	const settings: MenuButtonEntry[] = [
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

<MenuButton items={settings} bind:checked>View</MenuButton>
<p>Checked: {checked.join(', ')}</p>

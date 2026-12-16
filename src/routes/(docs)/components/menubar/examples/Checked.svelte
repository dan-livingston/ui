<script lang="ts">
	import { Menubar, type MenubarItem } from '@dan-livingston/ui';

	const menus: MenubarItem[] = [
		{
			value: 'view',
			label: 'View',
			items: [
				{ type: 'checkbox', value: 'wrap', label: 'Word wrap' },
				{ type: 'checkbox', value: 'ruler', label: 'Ruler' },
				{ type: 'separator' },
				{
					type: 'radio-group',
					label: 'Zoom',
					items: [
						{ value: 'small', label: 'Small' },
						{ value: 'medium', label: 'Medium' },
						{ value: 'large', label: 'Large' }
					]
				}
			]
		}
	];

	let checked = $state(['ruler', 'medium']);
</script>

<Menubar label="Editor" items={menus} bind:checked />
<p>Checked: {checked.join(', ')}</p>

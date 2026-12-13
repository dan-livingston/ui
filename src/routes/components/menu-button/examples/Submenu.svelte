<script lang="ts">
	import { MenuButton, type MenuButtonEntry } from '@dan-livingston/ui';

	const actions: MenuButtonEntry[] = [
		{ value: 'open', label: 'Open' },
		{
			value: 'share',
			label: 'Share',
			items: [
				{ value: 'email', label: 'Email' },
				{ value: 'link', label: 'Copy link' }
			]
		},
		{ value: 'rename', label: 'Rename' }
	];

	let last = $state('');
</script>

<MenuButton items={actions} onselect={(value: string) => (last = value)}>File</MenuButton>
<p>Last action: {last || 'none'}</p>

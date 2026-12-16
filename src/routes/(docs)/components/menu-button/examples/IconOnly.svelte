<script lang="ts">
	import { MenuButton, type MenuButtonEntry } from '@dan-livingston/ui';

	const actions: MenuButtonEntry[] = [
		{ value: 'edit', label: 'Edit' },
		{ value: 'duplicate', label: 'Duplicate' },
		{ value: 'delete', label: 'Delete' }
	];
</script>

<MenuButton items={actions} aria-label="More actions">
	<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
		<circle cx="3" cy="8" r="1.5" />
		<circle cx="8" cy="8" r="1.5" />
		<circle cx="13" cy="8" r="1.5" />
	</svg>
</MenuButton>

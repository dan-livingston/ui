<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'General', href: 'https://example.com/general' },
				{ label: 'Notifications', href: 'https://example.com/notifications' },
				{ label: 'Privacy', href: 'https://example.com/privacy' }
			]
		}
	];
</script>

<div class="brand">
	<Sidebar aria-label="Settings" closeLabel="Close">
		{#snippet toggle()}
			Settings
		{/snippet}
		<NavList {sections} />
	</Sidebar>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-bg: light-dark(oklch(97% 0.02 165), oklch(26% 0.03 165));
		--ui-color-border: light-dark(oklch(55% 0.06 165), oklch(60% 0.06 165));
	}
</style>

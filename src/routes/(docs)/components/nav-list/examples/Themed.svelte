<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'General', href: 'https://example.com/general' },
				{ label: 'Notifications', href: 'https://example.com/notifications' }
			]
		},
		{
			heading: 'Account',
			links: [
				{ label: 'Profile', href: 'https://example.com/profile' },
				{ label: 'Privacy', href: 'https://example.com/privacy' }
			]
		}
	];
</script>

<div class="brand">
	<Sidebar aria-label="Settings">
		{#snippet toggle()}
			Settings
		{/snippet}
		<NavList {sections} current="https://example.com/general" />
	</Sidebar>
</div>

<style>
	.brand {
		--ui-color-accent: light-dark(oklch(50% 0.1 165), oklch(75% 0.13 165));
		--ui-color-bg: light-dark(oklch(97% 0.02 165), oklch(26% 0.03 165));
		--ui-radius-md: 1rem;
	}
</style>

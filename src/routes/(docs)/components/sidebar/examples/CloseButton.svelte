<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'Profile', href: 'https://example.com/profile' },
				{ label: 'Billing', href: 'https://example.com/billing' },
				{ label: 'Security', href: 'https://example.com/security' }
			]
		}
	];
</script>

<Sidebar aria-label="Account" closeLabel="Close">
	{#snippet toggle()}
		Account
	{/snippet}
	<NavList {sections} />
</Sidebar>

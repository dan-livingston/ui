<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'Inbox', href: 'https://example.com/inbox' },
				{ label: 'Drafts', href: 'https://example.com/drafts' },
				{ label: 'Sent', href: 'https://example.com/sent' }
			]
		}
	];
</script>

<Sidebar aria-label="Mail">
	{#snippet toggle()}
		Menu
	{/snippet}
	<NavList {sections} current="https://example.com/inbox" />
</Sidebar>

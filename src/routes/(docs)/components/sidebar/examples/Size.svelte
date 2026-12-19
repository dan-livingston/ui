<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'Recently added', href: 'https://example.com/recently-added' },
				{ label: 'Playlists', href: 'https://example.com/playlists' },
				{ label: 'Downloaded', href: 'https://example.com/downloaded' }
			]
		}
	];
</script>

<Sidebar aria-label="Library" style="--sidebar-inline-size: 20rem">
	{#snippet toggle()}
		Library
	{/snippet}
	<NavList {sections} />
</Sidebar>

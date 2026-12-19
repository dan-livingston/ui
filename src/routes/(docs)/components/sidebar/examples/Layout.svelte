<script lang="ts">
	import { NavList, Sidebar } from '@dan-livingston/ui';

	const sections = [
		{
			links: [
				{ label: 'Roadmap', href: 'https://example.com/roadmap' },
				{ label: 'Releases', href: 'https://example.com/releases' },
				{ label: 'Issues', href: 'https://example.com/issues' }
			]
		}
	];

	let open = $state(false);

	// In an app that navigates without reloading, a link changes the page under the drawer, so close it.
	function closeOnLink(event: MouseEvent) {
		if (event.target instanceof Element && event.target.closest('a')) open = false;
	}
</script>

<div class="layout">
	<Sidebar aria-label="Projects" bind:open onclick={closeOnLink}>
		{#snippet toggle()}
			Projects
		{/snippet}
		<NavList {sections} />
	</Sidebar>
	<div class="content">
		<p class="title">Roadmap</p>
		<p>Plans for the next three releases, and what each one ships.</p>
	</div>
</div>

<style>
	.layout {
		display: grid;
		gap: var(--ui-space-4);
	}

	@media (width >= 48rem) {
		.layout {
			grid-template-columns: 12rem minmax(0, 1fr);
		}
	}

	.title {
		margin-block: 0 var(--ui-space-2);
		font-weight: var(--ui-font-weight-heading);
	}

	.content p {
		margin: 0;
	}
</style>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Disclosure, NavList } from '@dan-livingston/ui';
	import '@dan-livingston/ui/tokens.css';
	import '../../site/site.css';
	import { buildNav, type PageData } from '../../site/nav.ts';
	import ThemeToggle from '../../site/ThemeToggle.svelte';
	import { name } from '../../../package.json';

	let { children }: { children: Snippet } = $props();

	const nav = buildNav(
		import.meta.glob<PageData>('/src/routes/**/+page.md', { query: '?data', eager: true })
	);

	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));

	// URLs built from the pages' files, with no group, so they aren't typed as SvelteKit's route
	// IDs; resolve() takes them as they are.
	const href = (route: string) => resolve(route as '/(docs)');

	const sections = nav.map((section) => ({
		heading: section.title,
		links: section.pages.map((navPage) => ({ label: navPage.title, href: href(navPage.route) }))
	}));
</script>

<a class="skip-link" href="#main">Skip to content</a>

<header class="site-header">
	<a class="site-name" href={href('/')}>{name}</a>
	<ThemeToggle />
</header>

<div class="site-body">
	<!-- Collapses into the disclosure only on narrow screens; site.css keeps it open elsewhere. -->
	<Disclosure class="site-nav" bind:open={menuOpen}>
		{#snippet summary()}Menu{/snippet}
		<nav aria-label="Documentation">
			<NavList {sections} current={page.url.pathname} />
		</nav>
	</Disclosure>

	<main id="main">
		{@render children()}
	</main>
</div>

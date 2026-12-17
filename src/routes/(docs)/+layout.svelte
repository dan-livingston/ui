<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { Disclosure } from '@dan-livingston/ui';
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
			{#each nav as section, index (section.title)}
				<p class="site-nav-section" id="nav-section-{index}">{section.title}</p>
				<ul aria-labelledby="nav-section-{index}">
					{#each section.pages as navPage (navPage.route)}
						<li>
							<a
								href={href(navPage.route)}
								aria-current={page.url.pathname === href(navPage.route) ? 'page' : undefined}
							>
								{navPage.title}
							</a>
						</li>
					{/each}
				</ul>
			{/each}
		</nav>
	</Disclosure>

	<main id="main">
		{@render children()}
	</main>
</div>

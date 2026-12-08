<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import '@dan-livingston/ui/tokens.css';
	import '../site/site.css';
	import { buildNav, type PageData } from '../site/nav.ts';
	import ThemeToggle from '../site/ThemeToggle.svelte';
	import { name } from '../../package.json';

	let { children }: { children: Snippet } = $props();

	const nav = buildNav(
		import.meta.glob<PageData>('/src/routes/**/+page.md', { query: '?data', eager: true })
	);

	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));

	// Routes come from the file system, so they aren't typed as SvelteKit's route IDs.
	const href = (route: string) => resolve(route as '/');
</script>

<a class="skip-link" href="#main">Skip to content</a>

<header class="site-header">
	<a class="site-name" href={href('/')}>{name}</a>
	<ThemeToggle />
</header>

<div class="site-body">
	<div class={['site-nav', { open: menuOpen }]}>
		<!-- Only shown on narrow screens, where the sidebar collapses. -->
		<button
			type="button"
			class="site-nav-toggle"
			aria-expanded={menuOpen}
			aria-controls="site-nav"
			onclick={() => (menuOpen = !menuOpen)}
		>
			Menu
		</button>
		<nav id="site-nav" aria-label="Documentation">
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
	</div>

	<main id="main">
		{@render children()}
	</main>
</div>

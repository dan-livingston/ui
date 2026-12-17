<!-- The template of a component's page, `src/routes/(docs)/components/<name>/+page.md`. -->
<script module lang="ts">
	export { default as pre } from '../CodeBlock.svelte';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { PluginData } from 'mdsvex';
	import DocPage from '../DocPage.svelte';
	import { componentOfPage, repository } from '../pages.ts';

	let { plugin_data, children }: { plugin_data?: PluginData; children: Snippet } = $props();

	// The page's folder names the component's folder in src/lib.
	let folder = $derived(componentOfPage(plugin_data?.page?.edit_url ?? ''));
	let source = $derived(folder && `${repository}/tree/main/src/lib/${folder}`);
</script>

<DocPage {plugin_data} {children} class="component-page">
	{#snippet links()}
		{#if source}
			<!-- An external link, which resolve() doesn't apply to. -->
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={source}>View source on GitHub</a>
		{/if}
	{/snippet}
</DocPage>

<!-- What both page templates share: the page's title, its content, its contents list and edit link. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { PluginData } from 'mdsvex';
	import Toc from '@mdsvex/plugin-toc/Toc.svelte';
	import { Disclosure } from '@dan-livingston/ui';
	import { name } from '../../package.json';

	interface Props {
		plugin_data?: PluginData;
		children: Snippet;
		/** Links shown with the edit link, such as a component's source. */
		links?: Snippet;
		class?: string;
	}

	let { plugin_data, children, links, class: className }: Props = $props();

	let title = $derived(plugin_data?.page?.title);
	let headings = $derived(plugin_data?.toc?.headings ?? []);
</script>

<svelte:head>
	<title>{title && title !== name ? `${title} · ${name}` : name}</title>
</svelte:head>

<div class={['doc-page', className]}>
	<article class="doc-content">
		{#if headings.length > 0}
			<!-- Narrow screens have no room for the contents beside the page, so it sits above it. -->
			<Disclosure class="doc-toc-narrow">
				{#snippet summary()}On this page{/snippet}
				<Toc {headings} aria-label="On this page" />
			</Disclosure>
		{/if}
		{@render children()}
		<footer class="doc-footer">
			{@render links?.()}
			{#if plugin_data?.page?.edit_url}
				<!-- An external link, which resolve() doesn't apply to. -->
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={plugin_data.page.edit_url}>Edit this page on GitHub</a>
			{/if}
		</footer>
	</article>
	{#if headings.length > 0}
		<aside class="doc-toc">
			<Toc {headings}>
				{#snippet label()}On this page{/snippet}
			</Toc>
		</aside>
	{/if}
</div>

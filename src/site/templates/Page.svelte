<!-- The template of every page but a component's. -->
<script module lang="ts">
	export { default as pre } from '../CodeBlock.svelte';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { PluginData } from 'mdsvex';
	import DocPage from '../DocPage.svelte';

	let { plugin_data, children }: { plugin_data?: PluginData; children: Snippet } = $props();
</script>

<DocPage {plugin_data} {children} />

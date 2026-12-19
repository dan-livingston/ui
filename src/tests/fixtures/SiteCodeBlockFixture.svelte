<!-- The site's CodeBlock as a template renders a fence: highlighted markup as its children. -->
<script lang="ts">
	import CodeBlock from '../../site/CodeBlock.svelte';

	let props: { code?: string; title?: string; nocopy?: boolean } = $props();
</script>

<CodeBlock {...props} lang="sh">
	<pre class="twinkleplop"><code><span class="tok keyword">pnpm</span> add ui</code></pre>
</CodeBlock>

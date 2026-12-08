<!-- A CodeBlock as a template renders a fence: highlighted markup as its children. -->
<script lang="ts">
	import CodeBlock from '../../site/CodeBlock.svelte';

	let props: { code?: string; title?: string; caption?: string; nocopy?: boolean } = $props();
</script>

<CodeBlock {...props} lang="sh"><pre><code>pnpm add ui</code></pre></CodeBlock>

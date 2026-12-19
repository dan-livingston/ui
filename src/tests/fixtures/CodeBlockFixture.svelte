<!--
	Code blocks with their snippet switched on by a plain flag, so a server render driven from the
	browser, where props must be serializable, can render it: `highlighted` renders the code as
	highlighted markup, and `copies` renders several blocks.
-->
<script lang="ts">
	import { CodeBlock, type CodeBlockProps } from '#lib';

	let {
		highlighted = false,
		copies = 1,
		...props
	}: Partial<Omit<CodeBlockProps, 'children' | 'ref'>> & {
		highlighted?: boolean;
		copies?: number;
	} = $props();
</script>

{#snippet highlight()}
	<pre class="highlighted"><code><span class="command">pnpm</span> add ui</code></pre>
{/snippet}

{#each { length: copies }, copy (copy)}
	<CodeBlock code="pnpm add ui" {...props} children={highlighted ? highlight : undefined} />
{/each}

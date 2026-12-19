<script lang="ts">
	import { CodeBlock } from '@dan-livingston/ui';

	const code = "import { CodeBlock } from '@dan-livingston/ui';";
</script>

<CodeBlock {code} copyLabel="Copy code" copiedMessage="Copied" copyFailedMessage="Copy failed">
	<pre><code
			><span class="keyword">import</span> &lbrace; CodeBlock &rbrace; <span class="keyword"
				>from</span
			> <span class="string">'@dan-livingston/ui'</span>;</code
		></pre>
</CodeBlock>

<style>
	.keyword {
		color: var(--ui-color-accent);
	}

	.string {
		color: var(--ui-color-danger);
	}
</style>

<!--
	The library's CodeBlock, taking the props @mdsvex/plugin-code-blocks passes its `pre` component.
	Templates export it as `pre`, so Markdown fences render through it, and Example's Code tab renders
	through it too. No page captions a fence, so it takes no `caption`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { CodeBlock } from '@dan-livingston/ui';

	interface Props {
		/** The highlighted `<pre>`. */
		children?: Snippet;
		/** The code a reader sees, which the button copies. */
		code?: string;
		lang?: string;
		title?: string;
		nocopy?: boolean | string;
	}

	let { children, code, lang, title, nocopy }: Props = $props();

	const copyable = $derived(!nocopy && code !== undefined);
</script>

<CodeBlock
	code={code ?? ''}
	{title}
	copyLabel={copyable ? (title ? `Copy code of ${title}` : 'Copy code') : undefined}
	copiedMessage="Copied"
	copyFailedMessage="Copy failed"
	data-language={lang || undefined}
	{children}
/>

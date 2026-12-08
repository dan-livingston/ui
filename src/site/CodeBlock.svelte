<!--
	The site's code block: the markup and copy behavior of @mdsvex/plugin-code-blocks' Pre.svelte,
	with an icon-only copy button that a Tooltip names. Templates export it as `pre`, so Markdown
	fences render through it, and Example's Code tab renders through it too.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button, Tooltip, type TooltipTrigger } from '@dan-livingston/ui';

	interface Props {
		children?: Snippet;
		/** The code a reader sees, which the button copies. */
		code?: string;
		lang?: string;
		title?: string;
		caption?: string;
		nocopy?: boolean | string;
	}

	let { children, code, lang, title, caption, nocopy }: Props = $props();

	let status: '' | 'copied' | 'failed' = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		clearTimeout(timer);
		try {
			await navigator.clipboard.writeText(code ?? '');
			status = 'copied';
		} catch {
			// No clipboard outside a secure context, or the reader refused it.
			status = 'failed';
		}
		timer = setTimeout(() => (status = ''), 2000);
	}

	$effect(() => () => clearTimeout(timer));
</script>

<div class="code-block" data-language={lang || undefined}>
	{#if title}<div class="code-block-title">{title}</div>{/if}
	<div class="code-block-body">
		{#if !nocopy && code !== undefined}
			<div class="code-block-actions">
				<!-- A live region is only read when it changes, so it is there from the start. -->
				<span class="code-block-status" role="status">
					{status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : ''}
				</span>
				<Tooltip text="Copy code" side="start">
					{#snippet children(trigger: TooltipTrigger)}
						<Button
							{...trigger()}
							class="code-block-copy"
							aria-label={title ? `Copy code of ${title}` : 'Copy code'}
							onclick={copy}
						>
							<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
								<rect x="5" y="5" width="8" height="8" rx="1" />
								<path d="M3 11V4a1 1 0 0 1 1-1h7" />
							</svg>
						</Button>
					{/snippet}
				</Tooltip>
			</div>
		{/if}
		{@render children?.()}
	</div>
	{#if caption}<div class="code-block-caption">{caption}</div>{/if}
</div>

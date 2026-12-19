<!--
	A block of code with a button that copies it. No APG pattern covers it: the code is a <pre> holding
	a <code>, as the HTML spec shows computer code
	(https://html.spec.whatwg.org/multipage/grouping-content.html#the-pre-element); the copy button
	follows the button pattern (https://www.w3.org/WAI/ARIA/apg/patterns/button/), and its outcome is
	announced through a status region (https://www.w3.org/TR/wai-aria-1.2/#status).
-->
<script lang="ts">
	import '../styles/tokens.css';
	import '../icon-button/icon-button.css';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import type { TooltipTrigger } from '../tooltip/tooltip.js';
	import type { CodeBlockProps } from './code-block.js';

	let {
		code,
		children,
		title,
		copyLabel,
		copiedMessage,
		copyFailedMessage,
		class: className,
		ref = $bindable(),
		...rest
	}: CodeBlockProps = $props();

	let status: 'idle' | 'copied' | 'failed' = $state('idle');
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		clearTimeout(timer);
		try {
			await navigator.clipboard.writeText(code);
			status = 'copied';
		} catch {
			// No clipboard outside a secure context, or the user refused it.
			status = 'failed';
		}
		// Cleared, so copying again changes the live region and is announced again.
		timer = setTimeout(() => (status = 'idle'), 2000);
	}

	$effect(() => () => clearTimeout(timer));
</script>

<div {...rest} bind:this={ref} class={['code-block', className]}>
	{#if title}<div class="title">{title}</div>{/if}
	<div class="body" data-copyable={copyLabel ? '' : undefined}>
		{#if copyLabel}
			<div class="actions">
				<!-- A live region is read only when it changes, so it's there from the start. -->
				<span class="status" role="status">
					{status === 'copied'
						? (copiedMessage ?? '')
						: status === 'failed'
							? (copyFailedMessage ?? '')
							: ''}
				</span>
				<Tooltip text={copyLabel} side="start">
					{#snippet children(trigger: TooltipTrigger)}
						<button
							{...trigger()}
							type="button"
							class="copy"
							data-ui-icon-button
							aria-label={copyLabel}
							onclick={copy}
						>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<rect x="5" y="5" width="8" height="8" rx="1" />
								<path d="M3 11V4a1 1 0 0 1 1-1h7" />
							</svg>
						</button>
					{/snippet}
				</Tooltip>
			</div>
		{/if}
		{#if children}
			{@render children()}
		{:else}
			<pre><code>{code}</code></pre>
		{/if}
	</div>
</div>

<style>
	:where(.code-block) {
		margin-block: var(--ui-space-4);
		color: var(--ui-color-fg);
	}

	:where(.title) {
		padding-block: var(--ui-space-1);
		padding-inline: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-block-end: none;
		border-start-start-radius: var(--ui-radius-md);
		border-start-end-radius: var(--ui-radius-md);
		font-size: 0.875em;
		font-weight: var(--ui-font-weight-heading);
	}

	/*
		Code reads left to right in every script, so the code and the button at its end keep that
		direction on a right-to-left page; only the title follows the page.
	*/
	:where(.body) {
		position: relative;
		direction: ltr;
	}

	/* Global, so a `<pre>` that `children` renders takes the same look as the block's own. */
	:where(.body) :global(:where(pre)) {
		margin: 0;
		padding-block: var(--ui-space-3);
		padding-inline: var(--ui-space-4);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: color-mix(in oklch, var(--ui-color-fg) 3%, var(--ui-color-bg));
		font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
		font-size: 0.875em;
		line-height: 1.5;
		tab-size: 2;
		/* Long lines wrap rather than scroll, since only a focusable region can be scrolled by keyboard. */
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	/* Room at the end for the copy button, so it never covers the end of a line. */
	:where(.body[data-copyable]) :global(:where(pre)) {
		padding-inline-end: calc(var(--ui-space-2) * 2 + var(--ui-space-1) * 2 + var(--ui-icon-size));
	}

	:where(.body) :global(:where(code)) {
		font: inherit;
	}

	:where(.title) + :where(.body) :global(:where(pre)) {
		border-start-start-radius: 0;
		border-start-end-radius: 0;
	}

	/*
		Centred on the first line of code, so it's centred in a block of one line. The line is the
		code's 0.875em font times its 1.5 line height, in this box's font size; the button is an icon
		with space-1 around it.
	*/
	:where(.actions) {
		position: absolute;
		inset-block-start: calc(
			var(--ui-border-width) + var(--ui-space-3) +
				(1.3125em - var(--ui-icon-size) - var(--ui-space-1) * 2) / 2
		);
		inset-inline-end: var(--ui-space-2);
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);

		/* Copying needs script, so without it the button would do nothing. */
		@media (scripting: none) {
			display: none;
		}
	}

	:where(.status) {
		padding-inline: var(--ui-space-2);
		font-size: 0.8125em;
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-bg);
		/* The message is in the page's language, so it takes its direction from its own text. */
		unicode-bidi: plaintext;

		/*
			Empty, it takes no room but stays in the accessibility tree: a live region hidden until its
			news arrives isn't announced.
		*/
		&:where(:empty) {
			padding: 0;
		}
	}
</style>

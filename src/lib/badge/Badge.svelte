<!--
	A short status or category label. It isn't interactive and has no role: its text reads as part
	of the content around it. No APG pattern covers a static label; the closest ARIA feature is the
	generic role a <span> takes: https://www.w3.org/TR/wai-aria-1.2/#generic
-->
<script lang="ts">
	import '../styles/tokens.css';
	import type { BadgeProps } from './badge.js';

	let {
		children,
		variant = 'neutral',
		class: className,
		ref = $bindable(),
		...rest
	}: BadgeProps = $props();
</script>

<span {...rest} bind:this={ref} class={['badge', className]} data-variant={variant}>
	{@render children()}
</span>

<style>
	/* Sized in em, with no size prop, so it follows the text it sits in. */
	:where(.badge) {
		display: inline-block;
		max-inline-size: 100%;
		box-sizing: border-box;
		padding-block: 0.0625em;
		padding-inline: 0.5em;
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-fg);
		font-size: 0.875em;
		line-height: 1.4;
		overflow-wrap: anywhere;
		vertical-align: baseline;
	}

	:where(.badge:not([data-variant='neutral'])) {
		border-color: var(--badge-tone);
		background: color-mix(in oklch, var(--badge-tone) 15%, var(--ui-color-bg));
	}

	:where(.badge[data-variant='accent']) {
		--badge-tone: var(--ui-color-accent);
	}

	:where(.badge[data-variant='success']) {
		--badge-tone: var(--ui-color-success);
	}

	:where(.badge[data-variant='warning']) {
		--badge-tone: var(--ui-color-warning);
	}

	:where(.badge[data-variant='danger']) {
		--badge-tone: var(--ui-color-danger);
	}

	/* Every tone shows the same border, after the tones' rules so it wins over theirs. */
	:where(.badge) {
		@media (forced-colors: active) {
			border-color: CanvasText;
		}
	}
</style>

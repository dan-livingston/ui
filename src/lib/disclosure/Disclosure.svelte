<!--
	A button that shows and hides a section of content, following the WAI-ARIA disclosure pattern:
	https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import type { DisclosureProps } from './disclosure.js';

	let {
		summary,
		children,
		open = $bindable(false),
		onopenchange,
		class: className,
		style,
		ref = $bindable(),
		onclick: consumerOnclick,
		...rest
	}: DisclosureProps = $props();

	const id = $props.id();
	const contentId = `${id}-content`;

	function toggle() {
		open = !open;
		onopenchange?.(open);
	}
</script>

<div class={['disclosure', className]} {style}>
	<button
		{...rest}
		bind:this={ref}
		class="trigger"
		type="button"
		aria-expanded={open}
		aria-controls={contentId}
		onclick={composed(consumerOnclick, toggle)}
	>
		<span class="summary">{@render summary()}</span>
		<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 6l4 4 4-4" />
		</svg>
	</button>
	<div id={contentId} class="content" hidden={!open}>
		{@render children()}
	</div>
</div>

<style>
	:where(.disclosure) {
		color: var(--ui-color-fg);
		font: inherit;
	}

	:where(.trigger) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2);
		inline-size: 100%;
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: none;
		border-radius: var(--ui-radius-md);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;

		&:where(:hover:enabled) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: calc(-1 * var(--ui-focus-ring-width));
		}

		&:where(:disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}

	:where(.chevron) {
		flex: none;
		inline-size: var(--ui-icon-size);
		block-size: var(--ui-icon-size);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;

		@media (prefers-reduced-motion: no-preference) {
			transition: rotate 150ms ease-out;
		}
	}

	:where([aria-expanded='true'] > .chevron) {
		rotate: 180deg;
	}

	:where(.content) {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
	}
</style>

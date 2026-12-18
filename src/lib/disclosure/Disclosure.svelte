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
		<!-- The chevron sits inline in a line of its own, so it rests on the text's baseline. -->
		<span class="chevron-line">
			<svg class="chevron" viewBox="0 0 20 20" aria-hidden="true">
				<path d="M1.3 5.65 10 14.35l8.7-8.7" />
			</svg>
		</span>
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

	:where(.chevron-line) {
		flex: none;
	}

	/*
		The chevron's ink spans its viewBox's width, 20 units to the text's cap height, centred on the
		cap height, so turning it keeps it centred there, and its 2.6-unit stroke stays near a regular
		stem's, as MenuButton's chevron does.
	*/
	:where(.chevron) {
		inline-size: 1cap;
		block-size: 1cap;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;

		@media (prefers-reduced-motion: no-preference) {
			transition: rotate 150ms ease-out;
		}
	}

	:where([aria-expanded='true'] > .chevron-line > .chevron) {
		rotate: 180deg;
	}

	:where(.content) {
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
	}
</style>

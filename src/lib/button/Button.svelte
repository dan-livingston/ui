<!--
	A native button, optionally a toggle button exposed through aria-pressed, following the
	WAI-ARIA button pattern: https://www.w3.org/WAI/ARIA/apg/patterns/button/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import { composed } from '../events/composed.js';
	import type { ButtonProps } from './button.js';

	let {
		children,
		type = 'button',
		disabled = false,
		variant = 'default',
		pressed = $bindable(),
		onpressedchange,
		class: className,
		ref = $bindable(),
		onclick: consumerOnclick,
		...rest
	}: ButtonProps = $props();

	function toggle() {
		if (pressed === undefined) return;
		pressed = !pressed;
		onpressedchange?.(pressed);
	}
</script>

<button
	{...rest}
	bind:this={ref}
	class={['button', className]}
	{type}
	{disabled}
	data-variant={variant}
	aria-disabled={undefined}
	aria-pressed={pressed}
	onclick={composed(consumerOnclick, toggle)}
>
	{@render children()}
</button>

<style>
	:where(.button) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		padding-block: var(--ui-space-2);
		padding-inline: var(--ui-space-3);
		border: var(--ui-border-width) solid var(--ui-color-border);
		border-radius: var(--ui-radius-md);
		background: var(--ui-color-bg);
		color: var(--ui-color-fg);
		font: inherit;
		cursor: pointer;

		&:where(:hover:enabled) {
			background: color-mix(in oklch, var(--ui-color-accent) 10%, var(--ui-color-bg));
		}

		&:where(:focus-visible) {
			outline: var(--ui-focus-ring-width) solid var(--ui-color-accent);
			outline-offset: var(--ui-border-width);
		}

		&:where([data-variant='primary']) {
			--button-fill: var(--ui-color-accent);
		}

		&:where([data-variant='danger']) {
			--button-fill: var(--ui-color-danger);
		}

		&:where([data-variant='primary'], [data-variant='danger']) {
			border-color: var(--button-fill);
			background: var(--button-fill);
			color: var(--ui-color-bg);

			/*
				Hovering mixes in the text color, stripped of its hue, so the fill moves away from the
				background in either scheme and its background-colored text gains contrast. The hued text
				color would pull the danger fill's hue toward its own.
			*/
			&:where(:hover:enabled) {
				background: color-mix(
					in oklch,
					var(--button-fill) 85%,
					oklch(from var(--ui-color-fg) l 0 none)
				);
			}

			/*
				Forced colors replace the fill, so a doubled border marks the variant instead, with the
				padding giving up what the border takes so the button keeps its size. Primary and danger
				share it: no system color means danger, and a danger button's label says what it destroys.
			*/
			@media (forced-colors: active) {
				border-width: calc(2 * var(--ui-border-width));
				padding-block: calc(var(--ui-space-2) - var(--ui-border-width));
				padding-inline: calc(var(--ui-space-3) - var(--ui-border-width));
			}
		}

		&:where([aria-pressed='true']) {
			border-color: var(--ui-color-accent);
			background: var(--ui-color-accent);
			color: var(--ui-color-bg);

			@media (forced-colors: active) {
				background: SelectedItem;
				color: SelectedItemText;
			}
		}

		&:where(:disabled) {
			opacity: var(--ui-opacity-disabled);
			cursor: not-allowed;
		}
	}
</style>

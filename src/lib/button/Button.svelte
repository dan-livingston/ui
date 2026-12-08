<!--
	A native button, optionally a toggle button exposed through aria-pressed, following the
	WAI-ARIA button pattern: https://www.w3.org/WAI/ARIA/apg/patterns/button/
-->
<script lang="ts">
	import '../styles/tokens.css';
	import type { ButtonProps } from './button.js';

	let {
		children,
		type = 'button',
		disabled = false,
		pressed = $bindable(),
		onpressedchange,
		class: className,
		ref = $bindable(),
		onclick: consumerOnclick,
		...rest
	}: ButtonProps = $props();

	type ClickEvent = MouseEvent & { currentTarget: EventTarget & HTMLButtonElement };

	function onclick(event: ClickEvent) {
		consumerOnclick?.(event);
		if (event.defaultPrevented || pressed === undefined) return;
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
	aria-disabled={undefined}
	aria-pressed={pressed}
	{onclick}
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
